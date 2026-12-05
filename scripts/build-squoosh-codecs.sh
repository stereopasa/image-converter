#!/bin/sh
# Rebuild the four Squoosh codecs for Node from the vendor/squoosh submodule.
#
# src/engines/squoosh-codecs/ already contains the wasm committed on the pinned
# submodule commit. Those builds are browser workers. The engine hosts them in
# Node (file fetch, and a worker_threads stand-in for their pthread Workers).
# Run this script after moving the pin when Docker has several free GB. It
# replaces those files with ENVIRONMENT=node builds. It does not modify the
# submodule: each codec is copied to vendor/.build, compiled there, and the
# .js/.wasm files are copied back.
#
# C++ codecs use vendor/squoosh/codecs/cpp.Dockerfile. ENVIRONMENT=node is a
# make override, so the submodule Makefiles stay untouched. OxiPNG is built
# with wasm-pack --target nodejs and without the rayon feature.
set -eu

root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
squoosh=$root/vendor/squoosh
out=$root/src/engines/squoosh-codecs
work=$root/vendor/.build
image=squoosh-cpp

if [ ! -f "$squoosh/codecs/cpp.Dockerfile" ]; then
  echo "vendor/squoosh is missing. Run: git submodule update --init vendor/squoosh" >&2
  exit 1
fi

pin=$(git -C "$squoosh" rev-parse HEAD)
echo "Squoosh pin $pin"

mkdir -p "$out" "$work"
printf '%s\n' "$pin" > "$out/SQUOOSH_PIN"

docker build -t "$image" - < "$squoosh/codecs/cpp.Dockerfile"

stage() {
  name=$1
  dest=$work/$name
  rm -rf "$dest"
  mkdir -p "$dest"
  cp -R "$squoosh/codecs/$name/." "$dest/"
  rm -rf "$dest/node_modules"
  printf '%s\n' "$dest"
}

build_cpp() {
  name=$1
  shift
  src=$(stage "$name")
  # The image CMD is `emmake make`. A command here replaces it, so repeat that
  # and pass make overrides after the target list.
  docker run --rm -v "$src":/src -w /src "$image" \
    sh -c "emmake make -j\$(nproc) $*"
  built=$src
}

copy_enc() {
  src=$1
  base=$2
  cp "$src/enc/$base.js" "$out/$base.js"
  cp "$src/enc/$base.wasm" "$out/$base.wasm"
  if [ -f "$src/enc/$base.worker.js" ]; then
    cp "$src/enc/$base.worker.js" "$out/$base.worker.js"
  fi
}

echo "Building MozJPEG"
build_cpp mozjpeg ENVIRONMENT=node
copy_enc "$built" mozjpeg_enc

echo "Building WebP"
build_cpp webp ENVIRONMENT=node
copy_enc "$built" webp_enc

echo "Building AVIF (this compiles libaom)"
build_cpp avif ENVIRONMENT=node
copy_enc "$built" avif_enc_mt

echo "Building OxiPNG"
oxi=$(stage oxipng)
docker run --rm -v "$oxi":/src -w /src rust:1.84-bookworm bash -lc '
  set -eu
  rustup target add wasm32-unknown-unknown
  case $(uname -m) in
    aarch64|arm64) pack=wasm-pack-v0.13.1-aarch64-unknown-linux-musl ;;
    x86_64) pack=wasm-pack-v0.13.1-x86_64-unknown-linux-musl ;;
    *) echo "unsupported architecture $(uname -m)" >&2; exit 1 ;;
  esac
  curl -sL "https://github.com/rustwasm/wasm-pack/releases/download/v0.13.1/${pack}.tar.gz" | tar xz
  mv "${pack}/wasm-pack" /usr/local/bin/wasm-pack
  wasm-pack build --target nodejs -- --locked
'
cp "$oxi/pkg/squoosh_oxipng.js" "$out/squoosh_oxipng.js"
cp "$oxi/pkg/squoosh_oxipng_bg.wasm" "$out/squoosh_oxipng_bg.wasm"
if [ -d "$oxi/pkg/snippets" ]; then
  rm -rf "$out/snippets"
  cp -R "$oxi/pkg/snippets" "$out/snippets"
fi

rm -rf "$work"
echo "Wrote Node codecs to $out"
