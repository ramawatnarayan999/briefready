#!/usr/bin/env bash
# prepare_github.sh: safe pre-publish checks for BriefReady.
#
#   bash prepare_github.sh /path/to/briefready            report only (nothing changes)
#   bash prepare_github.sh /path/to/briefready --apply    fix permissions, .gitignore, untrack env files
#
# It never deletes files, never commits, never pushes, never rewrites git history,
# and never prints secret values.

set -u
ROOT="${1:-.}"
APPLY=0
[ "${2:-}" = "--apply" ] && APPLY=1

cd "$ROOT" 2>/dev/null || { echo "Folder not found: $ROOT"; exit 1; }
ROOT="$(pwd)"
# Compare files with the project directory owner, not the account running this
# check (Desktop Commander may execute as root while the project belongs to nr).
ME="$(stat -c '%U' .)"
MYGROUP="$(stat -c '%G' .)"
WARN=0
FIX=0

say()  { printf '%s\n' "$*"; }
ok()   { say "  [ok]    $*"; }
warn() { say "  [warn]  $*"; WARN=$((WARN+1)); }
did()  { say "  [fixed] $*"; FIX=$((FIX+1)); }
head1(){ say ""; say "== $* =="; }

PRUNE=( -name node_modules -o -name .git -o -name .venv -o -name venv -o -name dist \
        -o -name __pycache__ -o -name .pytest_cache -o -name .hypothesis -o -name .ruff_cache \
        -o -name playwright-report -o -name test-results )
GREP_EXC=( --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=.venv --exclude-dir=venv \
           --exclude-dir=dist --exclude-dir=__pycache__ --exclude-dir=.pytest_cache )

IS_GIT=0
[ -d .git ] && IS_GIT=1

say "BriefReady publish check"
say "Folder: $ROOT"
if [ $APPLY -eq 1 ]; then say "Mode: APPLY (fixes are made)"; else say "Mode: REPORT ONLY (add --apply to fix)"; fi

head1 "1. Project layout"
[ -f package.json ] && ok "root-level package.json found" || warn "package.json missing at repository root"
[ -d src ] && ok "root-level src/ found" || warn "src/ missing at repository root"
[ -d backend ] && ok "backend/ found" || warn "backend/ not found"
[ -f README.md ] && ok "README.md found" || warn "README.md missing (judges read it first)"
[ -f LICENSE ] && ok "LICENSE found" || warn "no LICENSE file (choose one on purpose, or state 'all rights reserved')"
[ -f backend/.env.example ] && ok "backend/.env.example found" || warn "backend/.env.example missing"

head1 "2. Ownership"
BAD_OWNER=$(find . \( "${PRUNE[@]}" \) -prune -o ! -user "$ME" -print 2>/dev/null | wc -l)
BAD_ROOT_DIRS=0
for d in .git dist test-results backend/.venv; do
  if [ -e "$d" ] && [ "$(find "$d" ! -user "$ME" -print -quit 2>/dev/null)" != "" ]; then
    BAD_ROOT_DIRS=$((BAD_ROOT_DIRS+1))
  fi
done
if [ "$BAD_OWNER" -eq 0 ] && [ "$BAD_ROOT_DIRS" -eq 0 ]; then
  ok "all files belong to $ME"
else
  warn "$BAD_OWNER source files and $BAD_ROOT_DIRS build/git/venv directories contain files not owned by $ME. Run: sudo chown -R $ME:$MYGROUP \"$ROOT\""
fi

head1 "3. Permissions (folders 755, files 644, scripts 755, .env 600)"
BAD_DIRS=$(find . \( "${PRUNE[@]}" \) -prune -o -type d ! -perm 755 -print 2>/dev/null | wc -l)
BAD_FILES=$(find . \( "${PRUNE[@]}" \) -prune -o -type f ! -name '.env' ! -name '.env.*' ! -name '*.sh' ! -perm 644 -print 2>/dev/null | wc -l)
BAD_SH=$(find . \( "${PRUNE[@]}" \) -prune -o -type f -name '*.sh' ! -perm 755 -print 2>/dev/null | wc -l)
BAD_ENV=$(find . \( "${PRUNE[@]}" \) -prune -o -type f \( -name '.env' -o -name '.env.*' \) ! -name '.env.example' ! -perm 600 -print 2>/dev/null | wc -l)
BAD_EX=$(find . \( "${PRUNE[@]}" \) -prune -o -type f -name '.env.example' ! -perm 644 -print 2>/dev/null | wc -l)
if [ $APPLY -eq 1 ]; then
  find . \( "${PRUNE[@]}" \) -prune -o -type d ! -perm 755 -exec chmod 755 {} + 2>/dev/null
  find . \( "${PRUNE[@]}" \) -prune -o -type f ! -name '.env' ! -name '.env.*' ! -name '*.sh' ! -perm 644 -exec chmod 644 {} + 2>/dev/null
  find . \( "${PRUNE[@]}" \) -prune -o -type f -name '*.sh' ! -perm 755 -exec chmod 755 {} + 2>/dev/null
  find . \( "${PRUNE[@]}" \) -prune -o -type f \( -name '.env' -o -name '.env.*' \) ! -name '.env.example' ! -perm 600 -exec chmod 600 {} + 2>/dev/null
  find . \( "${PRUNE[@]}" \) -prune -o -type f -name '.env.example' ! -perm 644 -exec chmod 644 {} + 2>/dev/null
  did "folders: $BAD_DIRS, files: $BAD_FILES, scripts: $BAD_SH, env files: $BAD_ENV, env example: $BAD_EX corrected"
else
  [ "$BAD_DIRS" -eq 0 ]  && ok "folders are 755" || warn "$BAD_DIRS folders are not 755"
  [ "$BAD_FILES" -eq 0 ] && ok "files are 644"   || warn "$BAD_FILES files are not 644"
  [ "$BAD_SH" -eq 0 ]    && ok "scripts are 755" || warn "$BAD_SH scripts are not 755"
  [ "$BAD_ENV" -eq 0 ]   && ok ".env files are 600" || warn "$BAD_ENV .env files are not 600 (anyone on the machine may read them)"
  [ "$BAD_EX" -eq 0 ]    && ok ".env.example is 644" || warn ".env.example is not 644"
fi
WORLD_W=$(find . \( "${PRUNE[@]}" \) -prune -o -perm -o+w ! -type l -print 2>/dev/null | wc -l)
[ "$WORLD_W" -eq 0 ] && ok "nothing is world-writable" || warn "$WORLD_W items are world-writable (777 style)"

head1 "4. .gitignore"
NEED=( ".env" ".env.*" "!.env.example" "node_modules/" "dist/" ".venv/" "venv/" "__pycache__/" "*.pyc" \
       ".pytest_cache/" ".hypothesis/" ".ruff_cache/" "playwright-report/" "test-results/" "*.log" ".DS_Store" )
if [ ! -f .gitignore ]; then
  if [ $APPLY -eq 1 ]; then : > .gitignore; did "created .gitignore"; else warn "no .gitignore at the repo root"; fi
fi
for line in "${NEED[@]}"; do
  if ! grep -qxF -- "$line" .gitignore 2>/dev/null; then
    if [ $APPLY -eq 1 ]; then
      printf '%s\n' "$line" >> .gitignore
      did "added '$line' to .gitignore"
    else
      warn ".gitignore is missing '$line'"
    fi
  fi
done
if [ $IS_GIT -eq 1 ]; then
  while IFS= read -r f; do
    [ -z "$f" ] && continue
    if git -c safe.directory="$ROOT" check-ignore -q --no-index -- "$f" 2>/dev/null; then ok "$f is ignored by git"; else warn "$f is NOT ignored by git"; fi
  done < <(find . \( "${PRUNE[@]}" \) -prune -o -type f \( -name '.env' -o -name '.env.*' \) ! -name '.env.example' -print 2>/dev/null | sed 's|^\./||')
fi

head1 "5. Secrets in files (values are never printed)"
LEAKS=0
scan() {  # $1 = label, $2 = regex
  local f
  while IFS= read -r f; do
    [ -z "$f" ] && continue
    if [ $IS_GIT -eq 1 ] && git -c safe.directory="$ROOT" check-ignore -q --no-index -- "${f#./}" 2>/dev/null; then continue; fi
    case "$f" in
      */.env|./.env)
        if [ $IS_GIT -eq 0 ]; then
          warn "$1 found in $f (make sure .env is ignored before you publish)"; LEAKS=$((LEAKS+1))
        elif git -c safe.directory="$ROOT" ls-files --error-unmatch -- "${f#./}" >/dev/null 2>&1; then
          warn "$1 found in $f and git is tracking that file"; LEAKS=$((LEAKS+1))
        fi
        continue;;
    esac
    warn "$1 found in $f"
    LEAKS=$((LEAKS+1))
  done < <(grep -rIlE "${GREP_EXC[@]}" -e "$2" . 2>/dev/null)
}
scan "Google API key" 'AIza[0-9A-Za-z_-]{35}'
scan "Groq API key" 'gsk_[A-Za-z0-9_-]{20,}' 
scan "private key"    '-----BEGIN [A-Z ]*PRIVATE KEY-----'
scan "long secret value" '(API_KEY|SECRET|TOKEN|PASSWORD)[A-Za-z_]*[[:space:]]*[=:][[:space:]]*["'"'"']?[A-Za-z0-9_-]{24,}'
[ "$LEAKS" -eq 0 ] && ok "no keys found in publishable files"
if [ -f backend/.env.example ]; then
  if grep -qE '^[A-Za-z_]*(KEY|SECRET|TOKEN|PASSWORD)[A-Za-z_]*=.{20,}' backend/.env.example; then
    warn "backend/.env.example holds what looks like a real secret. Use a placeholder such as your_key_here"
  else
    ok "backend/.env.example has placeholders only"
  fi
fi
if grep -rIlE "${GREP_EXC[@]}" -e 'VITE_[A-Z_]*(KEY|SECRET|TOKEN|PASSWORD)' src vite.config.ts .env.example 2>/dev/null | grep -q .; then
  warn "a VITE_ variable looks like a secret. VITE_ values are public in the built site. Move it to the backend"
else
  ok "no secret-looking VITE_ variables in frontend source/config"
fi

head1 "6. Git state"
if [ $IS_GIT -eq 0 ]; then
  say "  Not a git repository yet. That is fine. Create .gitignore first, then run: git init"
else
  TRACKED=$(git -c safe.directory="$ROOT" ls-files 2>/dev/null | grep -E '(^|/)\.env($|\.)' | grep -vE '\.env\.example$')
  if [ -z "$TRACKED" ]; then
    ok "no .env file is tracked"
  else
    while IFS= read -r f; do
      if [ $APPLY -eq 1 ]; then
        git -c safe.directory="$ROOT" rm --cached -q -- "$f" && did "removed $f from git tracking (file kept on disk, nothing committed)"
      else
        warn "$f is tracked by git. Run: git rm --cached \"$f\""
      fi
    done <<< "$TRACKED"
  fi
  if git -c safe.directory="$ROOT" rev-parse --verify HEAD >/dev/null 2>&1; then
    H1=$(git -c safe.directory="$ROOT" log --all --oneline -- '.env' '*/.env' '*.env' 2>/dev/null | head -3)
    H2=$(git -c safe.directory="$ROOT" log --all -G'AIza[0-9A-Za-z_-]{35}|gsk_[A-Za-z0-9_-]{20,}' --oneline 2>/dev/null | head -3)
    if [ -n "$H1" ] || [ -n "$H2" ]; then
      warn "a secret file or key appears in git HISTORY. Create a NEW key, revoke the old one, then clean history before publishing"
    else
      ok "no .env file or Google key found in git history"
    fi
  else
    say "  No commits yet, so there is no history to leak from."
  fi
fi

head1 "7. Large files"
BIG=$(find . \( "${PRUNE[@]}" \) -prune -o -type f -size +5M -print 2>/dev/null | head -5)
if [ -z "$BIG" ]; then ok "no file over 5 MB"; else warn "large files (GitHub warns at 50 MB, Pages sites max 1 GB):"; say "$BIG"; fi

head1 "Summary"
say "  warnings: $WARN    fixes made: $FIX"
if [ $APPLY -eq 0 ] && [ "$WARN" -gt 0 ]; then say "  Run again with --apply to fix what can be fixed safely."; fi
say ""
say "Not done by this script (do these yourself):"
say "  1. If a key ever left your machine (commit, chat, screenshot), create a new one and revoke the old one."
say "  2. Publish only when the event's build window allows it. Commit dates are evidence."
say "  3. Set backend secrets in your host's dashboard, never in the repository."
say "  4. Re-run this script right before your first push."
[ "$WARN" -eq 0 ] && exit 0 || exit 2
