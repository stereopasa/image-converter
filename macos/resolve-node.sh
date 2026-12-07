#!/bin/bash
# Print the path of a Node.js 24+ binary.
# Finder Quick Actions start with PATH=/usr/bin:/bin:/usr/sbin:/sbin and do not
# load Homebrew, Vite+, nvm, or other version managers. Callers pass the Node
# recorded at install time as IMGCONV_NODE_HINT, or leave it in
# ~/.local/share/imgconv/node-hint.
set -euo pipefail
shopt -s nullglob

MIN_MAJOR=24

# read_version sets major, minor, and patch. It returns 1 when bin is missing
# or older than MIN_MAJOR.
read_version() {
  major=0
  minor=0
  patch=0
  [[ -n "$1" && -f "$1" && -x "$1" ]] || return 1
  local ver
  ver="$("$1" -p "process.versions.node" 2>/dev/null || true)"
  [[ "$ver" =~ ^([0-9]+)\.([0-9]+)\.([0-9]+) ]] || return 1
  major=$((10#${BASH_REMATCH[1]}))
  minor=$((10#${BASH_REMATCH[2]}))
  patch=$((10#${BASH_REMATCH[3]}))
  [[ "$major" -ge "$MIN_MAJOR" ]]
}

version_key() {
  printf '%05d%05d%05d' "$major" "$minor" "$patch"
}

remember() {
  local dir="$HOME/.local/share/imgconv"
  mkdir -p "$dir" 2>/dev/null || return 0
  printf '%s\n' "$1" > "$dir/node-path" 2>/dev/null || return 0
}

try_one() {
  read_version "$1" || return 1
  remember "$1"
  printf '%s\n' "$1"
  exit 0
}

pick_newest() {
  local bin best="" best_key="" key
  for bin in "$@"; do
    read_version "$bin" || continue
    key="$(version_key)"
    if [[ -z "$best" || "$key" > "$best_key" ]]; then
      best="$bin"
      best_key="$key"
    fi
  done
  [[ -n "$best" ]] || return 1
  remember "$best"
  printf '%s\n' "$best"
  exit 0
}

# Bash 3.2, the macOS /bin/bash, errors on "${empty[@]}" when nounset is on.
# Callers pass only non-empty lists.
emit_newest() {
  [[ $# -gt 0 ]] || return 0
  pick_newest "$@" || true
}

search_brew() {
  local -a prefixes
  prefixes=()
  if [[ -n "${IMGCONV_BREW_PREFIXES+x}" ]]; then
    if [[ -n "${IMGCONV_BREW_PREFIXES}" ]]; then
      IFS=':' read -r -a prefixes <<< "$IMGCONV_BREW_PREFIXES"
    fi
  else
    prefixes=(
      /opt/homebrew
      /usr/local
      /home/linuxbrew/.linuxbrew
      "$HOME/.linuxbrew"
      "$HOME/homebrew"
    )
  fi
  [[ ${#prefixes[@]} -gt 0 ]] || return 0
  local prefix
  local -a found
  for prefix in "${prefixes[@]}"; do
    [[ -n "$prefix" ]] || continue
    try_one "$prefix/bin/node" || true
    try_one "$prefix/opt/node/bin/node" || true
    found=( "$prefix"/opt/node@*/bin/node )
    if [[ ${#found[@]} -gt 0 ]]; then
      emit_newest "${found[@]}"
    fi
    found=( "$prefix"/Cellar/node/*/bin/node )
    if [[ ${#found[@]} -gt 0 ]]; then
      emit_newest "${found[@]}"
    fi
    found=( "$prefix"/Cellar/node@*/*/bin/node )
    if [[ ${#found[@]} -gt 0 ]]; then
      emit_newest "${found[@]}"
    fi
  done
}

search_vite_plus() {
  local -a roots found bins
  roots=("$HOME/.vite-plus" "$HOME/.local/share/vite-plus")
  if [[ -n "${XDG_DATA_HOME:-}" ]]; then
    roots+=("$XDG_DATA_HOME/vite-plus")
  fi
  if [[ -n "${VP_HOME:-}" ]]; then
    roots+=("$VP_HOME")
  fi
  if [[ -n "${VP_DATA_DIR:-}" ]]; then
    roots+=("$VP_DATA_DIR")
  fi
  bins=()
  local root
  for root in "${roots[@]}"; do
    found=( "$root"/js_runtime/node/*/bin/node )
    if [[ ${#found[@]} -gt 0 ]]; then
      bins+=("${found[@]}")
    fi
  done
  if [[ ${#bins[@]} -gt 0 ]]; then
    emit_newest "${bins[@]}"
  fi
}

search_nvm() {
  local -a dirs
  dirs=()
  if [[ -n "${NVM_DIR:-}" ]]; then
    dirs+=("$NVM_DIR")
  fi
  dirs+=("$HOME/.nvm")
  local dir target hops
  local -a bins
  for dir in "${dirs[@]}"; do
    [[ -d "$dir/versions/node" ]] || continue
    if [[ -f "$dir/alias/default" ]]; then
      target="$(tr -d '[:space:]' < "$dir/alias/default")"
      hops=0
      while [[ -n "$target" && -f "$dir/alias/$target" && "$hops" -lt 6 ]]; do
        target="$(tr -d '[:space:]' < "$dir/alias/$target")"
        hops=$((hops + 1))
      done
      case "$target" in
        v[0-9]*)
          try_one "$dir/versions/node/$target/bin/node" || true
          ;;
        [0-9]*.[0-9]*.[0-9]*)
          try_one "$dir/versions/node/v$target/bin/node" || true
          ;;
        [0-9]*)
          bins=( "$dir"/versions/node/v"$target".*/bin/node )
          if [[ ${#bins[@]} -gt 0 ]]; then
            emit_newest "${bins[@]}"
          fi
          ;;
      esac
    fi
    bins=( "$dir"/versions/node/*/bin/node )
    if [[ ${#bins[@]} -gt 0 ]]; then
      emit_newest "${bins[@]}"
    fi
  done
}

search_fnm() {
  local -a dirs found bins
  dirs=()
  if [[ -n "${FNM_DIR:-}" ]]; then
    dirs+=("$FNM_DIR")
  fi
  dirs+=(
    "$HOME/Library/Application Support/fnm"
    "$HOME/.local/share/fnm"
    "$HOME/.fnm"
  )
  bins=()
  local dir
  for dir in "${dirs[@]}"; do
    try_one "$dir/aliases/default/installation/bin/node" || true
    try_one "$dir/aliases/default/bin/node" || true
    found=( "$dir"/node-versions/*/installation/bin/node )
    if [[ ${#found[@]} -gt 0 ]]; then
      bins+=("${found[@]}")
    fi
  done
  if [[ ${#bins[@]} -gt 0 ]]; then
    emit_newest "${bins[@]}"
  fi
}

search_volta() {
  local -a homes found bins
  homes=()
  if [[ -n "${VOLTA_HOME:-}" ]]; then
    homes+=("$VOLTA_HOME")
  fi
  homes+=("$HOME/.volta")
  bins=()
  local home
  for home in "${homes[@]}"; do
    try_one "$home/bin/node" || true
    found=( "$home"/tools/image/node/*/bin/node )
    if [[ ${#found[@]} -gt 0 ]]; then
      bins+=("${found[@]}")
    fi
  done
  if [[ ${#bins[@]} -gt 0 ]]; then
    emit_newest "${bins[@]}"
  fi
}

search_version_dirs() {
  local -a roots found bins
  roots=("$@")
  bins=()
  local root
  [[ ${#roots[@]} -gt 0 ]] || return 0
  for root in "${roots[@]}"; do
    found=( "$root"/*/bin/node )
    if [[ ${#found[@]} -gt 0 ]]; then
      bins+=("${found[@]}")
    fi
  done
  if [[ ${#bins[@]} -gt 0 ]]; then
    emit_newest "${bins[@]}"
  fi
}

search_mise() {
  local -a roots
  roots=()
  if [[ -n "${MISE_DATA_DIR:-}" ]]; then
    roots+=("$MISE_DATA_DIR/installs/node")
  fi
  roots+=("${XDG_DATA_HOME:-$HOME/.local/share}/mise/installs/node" "$HOME/.local/share/mise/installs/node")
  search_version_dirs "${roots[@]}"
}

search_asdf() {
  local -a roots
  roots=()
  if [[ -n "${ASDF_DATA_DIR:-}" ]]; then
    roots+=("$ASDF_DATA_DIR/installs/nodejs")
  fi
  roots+=("$HOME/.asdf/installs/nodejs")
  search_version_dirs "${roots[@]}"
}

search_nodenv() {
  local -a roots
  roots=()
  if [[ -n "${NODENV_ROOT:-}" ]]; then
    roots+=("$NODENV_ROOT/versions")
  fi
  roots+=("$HOME/.nodenv/versions")
  search_version_dirs "${roots[@]}"
}

search_n() {
  local -a roots
  roots=()
  if [[ -n "${N_PREFIX:-}" ]]; then
    try_one "$N_PREFIX/bin/node" || true
    roots+=("$N_PREFIX/n/versions/node")
  else
    roots+=("/usr/local/n/versions/node")
  fi
  roots+=("$HOME/n/versions/node")
  search_version_dirs "${roots[@]}"
}

search_proto() {
  local -a roots
  roots=()
  if [[ -n "${PROTO_HOME:-}" ]]; then
    roots+=("$PROTO_HOME/tools/node")
  fi
  roots+=("$HOME/.proto/tools/node")
  search_version_dirs "${roots[@]}"
}

: "${HOME:?HOME is required}"

if [[ -n "${IMGCONV_NODE:-}" ]]; then
  try_one "$IMGCONV_NODE" || {
    echo "IMGCONV_NODE is not Node.js ${MIN_MAJOR} or newer: ${IMGCONV_NODE}" >&2
    exit 1
  }
fi

hint=""
if [[ -n "${IMGCONV_NODE_HINT:-}" ]]; then
  hint="$IMGCONV_NODE_HINT"
elif [[ -f "$HOME/.local/share/imgconv/node-hint" ]]; then
  hint="$(tr -d '\r\n' < "$HOME/.local/share/imgconv/node-hint")"
fi
[[ -n "$hint" ]] && try_one "$hint" || true

cached=""
if [[ -f "$HOME/.local/share/imgconv/node-path" ]]; then
  cached="$(tr -d '\r\n' < "$HOME/.local/share/imgconv/node-path")"
fi
[[ -n "$cached" ]] && try_one "$cached" || true

if command -v node >/dev/null 2>&1; then
  try_one "$(command -v node)" || true
fi

search_brew
search_vite_plus
search_nvm
search_fnm
search_volta
search_mise
search_asdf
search_nodenv
search_n
search_proto
try_one "$HOME/.nix-profile/bin/node" || true

# Last, so Homebrew and version managers still win when the recorded Node is gone.
# macos/install.sh --bundle-node puts this copy here.
try_one "$HOME/.local/share/imgconv/node/bin/node" || true

echo "imgconv could not find Node.js ${MIN_MAJOR} or newer." >&2
echo "Searched Homebrew, Vite+, nvm, fnm, Volta, mise, asdf, nodenv, n, proto, and ~/.local/share/imgconv/node." >&2
echo "Install Node.js ${MIN_MAJOR}+, run macos/install.sh --bundle-node, or set IMGCONV_NODE to the binary." >&2
exit 1
