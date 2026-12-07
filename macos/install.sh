#!/bin/bash
# Install the imgconv wrapper and the script a Finder Quick Action runs.
# --bundle-node keeps a pinned Node 24 in ~/.local/share/imgconv/node.
# IMGCONV_NODE_TARBALL and IMGCONV_NODE_SHA256 point that download at a
# local archive so tests never touch the network.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RELEASE="$ROOT/macos/node-release.json"
BUNDLE_DIR="$HOME/.local/share/imgconv/node"
BUNDLE_NODE="$BUNDLE_DIR/bin/node"

json_string() {
  local key="$1"
  local file="$2"
  local line
  line="$(sed -n "s/^[[:space:]]*\"${key}\"[[:space:]]*:[[:space:]]*\"\\([^\"]*\\)\".*/\\1/p" "$file")"
  printf '%s\n' "${line%%$'\n'*}"
}

node_version_string() {
  "$1" -p "process.versions.node" 2>/dev/null || true
}

node_is_new_enough() {
  local ver major
  ver="$(node_version_string "$1")"
  [[ "$ver" =~ ^([0-9]+)\.[0-9]+\.[0-9]+ ]] || return 1
  major=$((10#${BASH_REMATCH[1]}))
  [[ "$major" -ge 24 ]]
}

file_sha256() {
  if command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | awk '{print $1}'
  else
    sha256sum "$1" | awk '{print $1}'
  fi
}

darwin_target() {
  case "$(uname -m)" in
    arm64) printf '%s\n' darwin-arm64 ;;
    x86_64) printf '%s\n' darwin-x64 ;;
    *)
      echo "--bundle-node has a Node build for Apple Silicon and Intel only. This Mac is $(uname -m)." >&2
      exit 1
      ;;
  esac
}

install_bundled_node() {
  local version have target expected actual tarball downloaded stage
  version="$(json_string version "$RELEASE")"
  if [[ -z "$version" ]]; then
    echo "macos/node-release.json has no version." >&2
    exit 1
  fi
  if [[ -x "$BUNDLE_NODE" ]]; then
    have="$(node_version_string "$BUNDLE_NODE")"
    if [[ "$have" == "$version" ]]; then
      return 0
    fi
  fi

  downloaded=""
  if [[ -n "${IMGCONV_NODE_TARBALL:-}" ]]; then
    tarball="$IMGCONV_NODE_TARBALL"
    if [[ ! -f "$tarball" ]]; then
      echo "Node tarball not found: $tarball" >&2
      exit 1
    fi
  else
    if [[ "$(uname -s)" != "Darwin" ]]; then
      echo "--bundle-node downloads a macOS build of Node.js. This machine is $(uname -s) $(uname -m)." >&2
      exit 1
    fi
    target="$(darwin_target)"
    tarball="$(mktemp "${TMPDIR:-/tmp}/imgconv-node.XXXXXX")"
    downloaded="$tarball"
    echo "Downloading Node.js v${version} (${target})."
    if ! curl -fsSL --retry 3 --retry-delay 2 -o "$tarball" "https://nodejs.org/dist/v${version}/node-v${version}-${target}.tar.gz"; then
      rm -f "$tarball"
      echo "Could not download Node.js v${version}." >&2
      exit 1
    fi
  fi

  if [[ -n "${IMGCONV_NODE_SHA256:-}" ]]; then
    expected="$IMGCONV_NODE_SHA256"
  elif [[ -n "${target:-}" ]]; then
    expected="$(json_string "$target" "$RELEASE")"
  else
    expected=""
  fi
  if [[ -z "$expected" ]]; then
    [[ -n "$downloaded" ]] && rm -f "$downloaded"
    echo "macos/node-release.json has no sha256 for this Node build." >&2
    exit 1
  fi
  actual="$(file_sha256 "$tarball")"
  if [[ "$actual" != "$expected" ]]; then
    [[ -n "$downloaded" ]] && rm -f "$downloaded"
    echo "Node.js tarball checksum does not match macos/node-release.json." >&2
    exit 1
  fi

  echo "Unpacking Node.js v${version}."
  stage="$(mktemp -d "${TMPDIR:-/tmp}/imgconv-node.XXXXXX")"
  if ! tar -xzf "$tarball" -C "$stage" --strip-components=1; then
    rm -rf "$stage"
    [[ -n "$downloaded" ]] && rm -f "$downloaded"
    echo "Could not extract Node.js v${version}." >&2
    exit 1
  fi
  [[ -n "$downloaded" ]] && rm -f "$downloaded"
  chmod +x "$stage/bin/node" 2>/dev/null || true
  if [[ ! -x "$stage/bin/node" ]]; then
    rm -rf "$stage"
    echo "The Node tarball has no bin/node." >&2
    exit 1
  fi
  mkdir -p "$(dirname "$BUNDLE_DIR")"
  rm -rf "${BUNDLE_DIR}.tmp"
  mv "$stage" "${BUNDLE_DIR}.tmp"
  rm -rf "$BUNDLE_DIR"
  mv "${BUNDLE_DIR}.tmp" "$BUNDLE_DIR"
  if command -v xattr >/dev/null 2>&1; then
    xattr -dr com.apple.quarantine "$BUNDLE_DIR" 2>/dev/null || true
  fi

  have="$(node_version_string "$BUNDLE_NODE")"
  if [[ "$have" != "$version" ]]; then
    rm -rf "$BUNDLE_DIR"
    echo "The extracted Node is v${have:-unknown}, not the pinned v${version}." >&2
    exit 1
  fi
}

ensure_sharp() {
  local node="$1"
  local bindir
  if (cd "$ROOT" && "$node" --input-type=module -e "await import('sharp')") >/dev/null 2>&1; then
    return 0
  fi
  bindir="$(dirname "$node")"
  if [[ ! -x "$bindir/npm" ]]; then
    echo "sharp is not installed, and $bindir has no npm to install it." >&2
    exit 1
  fi
  echo "Installing imgconv dependencies with the private Node."
  (
    cd "$ROOT"
    export PATH="$bindir${PATH:+:$PATH}"
    "$bindir/npm" install --omit=dev
  )
}

bundle=0
if [[ $# -gt 0 ]]; then
  case "$1" in
    --bundle-node) bundle=1 ;;
    *)
      echo "Unknown option: $1" >&2
      echo "Usage: macos/install.sh [--bundle-node]" >&2
      exit 1
      ;;
  esac
  if [[ $# -gt 1 ]]; then
    echo "Unknown option: $2" >&2
    exit 1
  fi
fi

using_bundle=0
NODE=""
candidate=""
if [[ "$bundle" -eq 1 ]]; then
  install_bundled_node
  NODE="$BUNDLE_NODE"
  using_bundle=1
else
  if command -v node >/dev/null 2>&1; then
    candidate="$(command -v node)"
    if node_is_new_enough "$candidate"; then
      NODE="$candidate"
    fi
  fi
  if [[ -z "$NODE" && -x "$BUNDLE_NODE" ]] && node_is_new_enough "$BUNDLE_NODE"; then
    NODE="$BUNDLE_NODE"
    using_bundle=1
  fi
  if [[ -z "$NODE" ]]; then
    if [[ -n "$candidate" ]]; then
      echo "Node.js 24 or newer is required. Found $("$candidate" -v) at $candidate." >&2
    else
      echo "Node.js 24 or newer is required." >&2
    fi
    echo "Run bash macos/install.sh --bundle-node to download a private copy into ~/.local/share/imgconv/node." >&2
    exit 1
  fi
fi

if [[ "$using_bundle" -eq 1 ]]; then
  ensure_sharp "$NODE"
fi

mkdir -p "$HOME/.local/bin" "$HOME/.local/share/imgconv"
cp "$ROOT/macos/convert-images.sh" "$HOME/.local/share/imgconv/convert-images.sh"
cp "$ROOT/macos/resolve-node.sh" "$HOME/.local/share/imgconv/resolve-node.sh"
chmod +x "$HOME/.local/share/imgconv/convert-images.sh" "$HOME/.local/share/imgconv/resolve-node.sh" "$ROOT/src/cli.ts"
printf '%s\n' "$NODE" > "$HOME/.local/share/imgconv/node-hint"

# The wrapper asks resolve-node.sh for a binary. Quick Actions keep a minimal
# PATH, so a Homebrew or Vite+ upgrade can remove the Node found at install.
cat > "$HOME/.local/bin/imgconv" <<EOF
#!/bin/bash
set -euo pipefail
root="$ROOT"
share="\$HOME/.local/share/imgconv"
resolved="\$(bash "\$share/resolve-node.sh")" || exit 1
node_dir="\$(dirname "\$resolved")"
prefix="\$node_dir"
for dir in /opt/homebrew/bin /usr/local/bin; do
  [[ -d "\$dir" ]] || continue
  prefix="\$prefix:\$dir"
done
export PATH="\$prefix\${PATH:+:\$PATH}"
exec "\$resolved" "\$root/src/cli.ts" "\$@"
EOF
chmod +x "$HOME/.local/bin/imgconv"

# Drop the Quick Action this installer used to copy. It never registered with Finder.
if [[ "$(uname)" == "Darwin" ]]; then
  rm -rf "$HOME/Library/Services/Convert Images.workflow"
fi

echo "Installed $HOME/.local/bin/imgconv."
echo "On macOS, add a Finder Quick Action in Automator. See the README."
echo "Using $("$NODE" -v) at $NODE."
if [[ "$using_bundle" -eq 1 ]]; then
  echo "This is a private Node under $HOME/.local/share/imgconv/node."
fi
echo "Quick Actions also search Homebrew, Vite+, nvm, fnm, Volta, mise, asdf, nodenv, n, proto, and that private Node when the recorded one is gone."
