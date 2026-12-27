#!/bin/bash
# Puts the app online and turns on phone alerts. Run it again after any change to update the app.
# Needs git and the GitHub CLI (brew install gh, then gh auth login -s workflow).
set -e
cd "$(dirname "$0")"
HERE=$(pwd); NAME=bite-forecast; OWNER=$(gh api user -q .login)
gh auth setup-git
if gh repo view "$OWNER/$NAME" >/dev/null 2>&1; then
  TMP=$(mktemp -d); gh repo clone "$OWNER/$NAME" "$TMP" -- -q
  (cd "$HERE" && tar --exclude=.git -cf - .) | (cd "$TMP" && tar xf -)
  cd "$TMP"; git add -A
  if git diff --cached --quiet; then echo "Already up to date."; else git commit -qm "Update app"; git push -q; fi
else
  [ -d .git ] || git init -b main -q
  git add -A; git diff --cached --quiet || git commit -qm "Bite forecast"
  gh repo create "$NAME" --public --source=. --push
fi
gh api "repos/$OWNER/$NAME/pages" >/dev/null 2>&1 || gh api -X POST "repos/$OWNER/$NAME/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null
if ! gh secret list --repo "$OWNER/$NAME" | grep -q NTFY_TOPIC; then
  TOPIC="bite-$(openssl rand -hex 8)"
  gh secret set NTFY_TOPIC --body "$TOPIC" --repo "$OWNER/$NAME"
  echo "In the ntfy phone app, subscribe to this topic: $TOPIC"
fi
echo "App (ready in a minute or two): https://$OWNER.github.io/$NAME/"
echo "For the Google key, allow this website: https://$OWNER.github.io/*"
echo "Send a test alert: gh workflow run alerts.yml --repo $OWNER/$NAME"
