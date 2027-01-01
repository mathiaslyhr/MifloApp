#!/bin/bash
# Puts the app on the iPhone, by cable or over Wi-Fi.
#
#   npm run phone           live: new commits on this branch are fetched every few
#                           seconds and show up in the open app. Needs the Mac.
#                           Stop with Ctrl+C.
#   npm run phone -- keep   one finished app that also works away from the Mac.
#
# The phone needs Developer Mode on: Settings, Privacy & Security, Developer Mode.
set -euo pipefail
cd "$(dirname "$0")/.."

[ "$(uname)" = Darwin ] || { echo "This needs a Mac with Xcode."; exit 1; }
xcodebuild -version >/dev/null 2>&1 || { echo "Open Xcode once and let it finish installing, then try again."; exit 1; }

branch=$(git branch --show-current)
[ -n "$branch" ] || { echo "Check out a branch first."; exit 1; }

mode=Debug
[ "${1:-}" != keep ] || mode=Release

build() {
  npm install --no-audit --no-fund
  pod install --project-directory=ios
  npx react-native run-ios --device --no-packager --mode "$mode"
}

follow() {
  while sleep 5; do
    git fetch -q origin "$branch" 2>/dev/null || continue
    before=$(git rev-parse HEAD)
    [ "$(git rev-list --count HEAD..FETCH_HEAD)" -gt 0 ] || continue
    # Never touches your own unsaved or unpushed work: then it just says so.
    if ! git merge -q --ff-only FETCH_HEAD; then
      echo "New changes are waiting, but this folder has changes of its own."
      sleep 60
      continue
    fi
    echo "Updated: $(git log -1 --format=%s)"
    if ! git diff --quiet "$before" HEAD -- ios assets/fonts package-lock.json patches; then
      echo "This one needs a new install. Keep the phone close and unlocked."
      build || echo "The install failed. Unlock the phone, or plug it in, and run npm run phone again."
    fi
  done
}

if [ "$mode" = Release ]; then
  build
  echo "Done. This one works without the Mac. Run npm run phone to go live again."
  exit
fi

npx react-native start &
trap 'kill $(jobs -p) 2>/dev/null' EXIT
build
echo "Miflo is on the phone. Keep this window open and the phone on the same Wi-Fi."
follow
