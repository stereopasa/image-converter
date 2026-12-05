#!/bin/bash
# Install the imgconv wrapper and, on macOS, the Finder Quick Action.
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

if [[ "$(uname)" == "Darwin" ]]; then
  mkdir -p "$HOME/Library/Services"
  rm -rf "$HOME/Library/Services/Convert Images.workflow"
  cp -R "$ROOT/macos/convert-images.workflow" "$HOME/Library/Services/Convert Images.workflow"
  echo "Quick Action installed. In Finder, right-click a selection, then Quick Actions, Convert Images."
else
  echo "Installed $HOME/.local/bin/imgconv. The Finder Quick Action is only copied on macOS."
fi
echo "Using $("$NODE" -v) at $NODE."
