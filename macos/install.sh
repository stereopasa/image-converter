#!/bin/bash
# Install the imgconv wrapper and the script a Finder Quick Action runs.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NODE="$(command -v node || true)"
if [[ -z "$NODE" ]]; then
  echo "Node.js 24 or newer is required." >&2
  exit 1
fi

major="$("$NODE" -p "Number(process.versions.node.split('.')[0])")"
if [[ "$major" -lt 24 ]]; then
  echo "Node.js 24 or newer is required. Found $("$NODE" -v) at $NODE." >&2
  exit 1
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
echo "Quick Actions also search Homebrew, Vite+, nvm, fnm, Volta, mise, and asdf when that Node is gone."
