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
set formats to {"WebP", "AVIF", "JPEG", "PNG"}
set picked to choose from list formats with prompt "Convert to" default items {"WebP"}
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

scale=""
if [[ -n "${IMGCONV_SCALE+x}" ]]; then
  case "${IMGCONV_SCALE}" in
    "" | original | Original) scale="" ;;
    0.24 | 0.33 | 0.5 | 0.66 | 0.75 | 0.8) scale="${IMGCONV_SCALE}" ;;
    *)
      echo "Unknown scale: ${IMGCONV_SCALE}" >&2
      notify "Unknown scale: ${IMGCONV_SCALE}"
      exit 1
      ;;
  esac
elif [[ -z "${IMGCONV_FORMAT:-}" ]]; then
  choice="$(
    osascript <<'EOF'
set scales to {"Original", "24%", "33%", "50%", "66%", "75%", "80%"}
set picked to choose from list scales with prompt "Scale" default items {"Original"}
if picked is false then
  return ""
end if
return item 1 of picked
EOF
  )" || true
  choice="${choice//$'\r'/}"
  case "$choice" in
    "" | false) exit 0 ;;
    Original) scale="" ;;
    24%) scale="0.24" ;;
    33%) scale="0.33" ;;
    50%) scale="0.5" ;;
    66%) scale="0.66" ;;
    75%) scale="0.75" ;;
    80%) scale="0.8" ;;
    *)
      echo "Unknown scale: $choice" >&2
      exit 1
      ;;
  esac
fi

args=(convert --to "$format")
if [[ -n "$scale" ]]; then
  args+=(--scale "$scale")
fi

set +e
output="$("$IMGCONV" "${args[@]}" "$@")"
status=$?
set -e
printf '%s\n' "$output"
summary="${output##*$'\n'}"
notify "$summary"
exit "$status"
