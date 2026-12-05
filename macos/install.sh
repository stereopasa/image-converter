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
chmod +x "$HOME/.local/share/imgconv/convert-images.sh" "$ROOT/src/cli.ts"

cat > "$HOME/.local/bin/imgconv" <<EOF
#!/bin/bash
exec "$NODE" "$ROOT/src/cli.ts" "\$@"
EOF
chmod +x "$HOME/.local/bin/imgconv"

# Drop the Quick Action this installer used to copy. It never registered with Finder.
if [[ "$(uname)" == "Darwin" ]]; then
  rm -rf "$HOME/Library/Services/Convert Images.workflow"
fi

echo "Installed $HOME/.local/bin/imgconv."
echo "On macOS, add a Finder Quick Action in Automator. See the README."
echo "Using $("$NODE" -v) at $NODE."
