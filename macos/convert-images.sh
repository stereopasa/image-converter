#!/bin/bash
# Finder Quick Action entry. Pick a format, then call imgconv.
set -euo pipefail

IMGCONV="${IMGCONV:-$HOME/.local/bin/imgconv}"

notify() {
  local message="$1"
  if command -v osascript >/dev/null 2>&1; then
    osascript - "$message" <<'EOF'
on run argv
  display notification (item 1 of argv) with title "Convert Images"
end run
EOF
  fi
}

if [[ ! -x "$IMGCONV" ]]; then
  echo "imgconv is not installed at $IMGCONV. Run macos/install.sh." >&2
  notify "imgconv is not installed. Run macos/install.sh."
  exit 1
fi

if [[ "$#" -eq 0 ]]; then
  echo "No files selected." >&2
  notify "No files selected."
  exit 1
fi

if [[ -n "${IMGCONV_FORMAT:-}" ]]; then
  format="$IMGCONV_FORMAT"
else
  choice="$(
    osascript <<'EOF'
set formats to {"AVIF", "WebP", "JPEG", "PNG"}
set picked to choose from list formats with prompt "Convert to" default items {"AVIF"}
if picked is false then
  return ""
end if
return item 1 of picked
EOF
  )" || true
  choice="${choice//$'\r'/}"
  case "$choice" in
    "" | false) exit 0 ;;
    AVIF) format="avif" ;;
    WebP) format="webp" ;;
    JPEG) format="jpeg" ;;
    PNG) format="png" ;;
    *)
      echo "Unknown format: $choice" >&2
      exit 1
      ;;
  esac
fi

set +e
output="$("$IMGCONV" convert --to "$format" "$@")"
status=$?
set -e
printf '%s\n' "$output"
summary="${output##*$'\n'}"
notify "$summary"
exit "$status"
