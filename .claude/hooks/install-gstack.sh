#!/usr/bin/env bash
# SessionStart hook: installs gstack's skills on this computer the first time
# Claude Code opens SpendWise. gstack's tools are compiled per machine, so the
# repo can only start the install; it lives in ~/.claude/skills/gstack.
#
# - Does nothing once gstack is ready.
# - Runs the install in the background, so the session opens right away.
# - Never touches an existing or half-finished gstack folder.
# - After a failed install it stops retrying and points to the log.
#   Delete the .failed file (path printed below) to try again, or run
#   /gstack:gstack-setup.
set -u
unset CLAUDE_PLUGIN_ROOT CLAUDE_PLUGIN_DATA

base="${CLAUDE_CONFIG_DIR:-}"
if [ -z "$base" ]; then
  home="${HOME:-}"
  [ -z "$home" ] && home="${USERPROFILE:-}"
  [ -n "$home" ] || exit 0
  base="$home/.claude"
fi
case "${OSTYPE:-}" in
  msys*|cygwin*|win32*) command -v cygpath >/dev/null 2>&1 && base="$(cygpath -u "$base" 2>/dev/null || printf '%s' "$base")" ;;
esac
base="${base%/}"
case "$base" in /*) ;; *) exit 0 ;; esac

skills="$base/skills"
dir="$skills/gstack"
log="$skills/.gstack-install.log"
lock="$skills/.gstack-install.lock"
failed="$skills/.gstack-install.failed"

ready() {
  [ -f "$dir/bin/gstack-skill-start" ] || return 1
  [ -x "$dir/browse/dist/browse" ] || [ -f "$dir/browse/dist/browse.exe" ]
}

ready && exit 0

if [ -d "$lock" ]; then
  echo "gstack is still installing in the background (log: $log). Its slash commands appear after it finishes and Claude Code restarts."
  exit 0
fi

if [ -f "$failed" ]; then
  echo "The automatic gstack install failed earlier (log: $log). Run /gstack:gstack-setup to finish it, or delete $failed to let it retry."
  exit 0
fi

if [ -e "$dir" ] && [ ! -f "$dir/setup" ]; then
  echo "A gstack folder exists at $dir without its setup script, so it was left alone. Run /gstack:gstack-setup to check it."
  exit 0
fi

if ! command -v git >/dev/null 2>&1; then
  echo "gstack can't install automatically because Git isn't installed. Install Git from https://git-scm.com, then reopen Claude Code."
  exit 0
fi
case "${OSTYPE:-}" in
  msys*|cygwin*|win32*)
    if ! command -v node >/dev/null 2>&1; then
      echo "gstack can't install automatically because Node.js isn't installed. Install it from https://nodejs.org, then reopen Claude Code."
      exit 0
    fi ;;
esac

# setup installs Bun into ~/.local/bin when it is missing, but part of gstack's
# build calls plain `bun`. On a fresh computer or a cloud container that folder
# is often not on PATH yet, so add it (and Bun's own default folder) here.
home_u="${HOME:-${USERPROFILE:-}}"
case "${OSTYPE:-}" in
  msys*|cygwin*|win32*) command -v cygpath >/dev/null 2>&1 && home_u="$(cygpath -u "$home_u" 2>/dev/null || printf '%s' "$home_u")" ;;
esac
[ -n "$home_u" ] && PATH="$home_u/.local/bin:$home_u/.bun/bin:$PATH" && export PATH

mkdir -p -- "$skills" && mkdir -- "$lock" 2>/dev/null || exit 0

(
  trap 'rmdir -- "$lock" 2>/dev/null' EXIT
  (
    echo "gstack install started $(date)"
    if [ ! -e "$dir" ]; then
      git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git -- "$dir" || exit 1
    fi
    # --yes installs gstack's pinned, checksum-verified Bun if Bun is missing.
    ( cd -- "$dir" && ./setup --yes --quiet ) || exit 1
    echo "gstack install finished $(date)"
  ) >"$log" 2>&1 </dev/null
  status=$?
  if [ "$status" -ne 0 ] || ! ready; then
    echo "gstack install failed $(date)" >>"$log"
    : >"$failed"
  fi
) </dev/null >/dev/null 2>&1 &
disown 2>/dev/null || true

echo "gstack isn't installed on this computer yet, so it's installing in the background now (log: $log). It takes a few minutes. Its slash commands like /review and /qa appear after it finishes and Claude Code restarts."
exit 0
