#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Refusing to update: working tree has local changes. Commit, stash, or discard them first." >&2
  exit 1
fi

branch="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$branch" != "main" ]]; then
  echo "Refusing to update from '$branch': this updater only tracks main." >&2
  exit 1
fi

case "$(git remote get-url origin 2>/dev/null || true)" in
  https://github.com/binesheb/parking-management|https://github.com/binesheb/parking-management.git|git@github.com:binesheb/parking-management.git|ssh://git@github.com/binesheb/parking-management.git) ;;
  *) echo "Refusing update: untrusted origin." >&2; exit 1 ;;
esac

git fetch --prune origin main

local_sha="$(git rev-parse HEAD)"
remote_sha="$(git rev-parse origin/main)"

if [[ "$local_sha" == "$remote_sha" ]]; then
  echo "Already up to date with origin/main."
  exit 0
fi

if ! git merge-base --is-ancestor HEAD origin/main; then
  echo "Refusing to update: local main has diverged from origin/main. Resolve manually before retrying." >&2
  exit 1
fi

git merge --ff-only origin/main
if ! bash "$repo_root/scripts/bootstrap.sh"; then
  echo "Firmware validation failed; restoring previous source revision." >&2
  git reset --keep "$local_sha" || { echo "Rollback blocked; inspect local changes." >&2; exit 1; }
  echo "Source restored; rebuild the previous version before use. No device was flashed." >&2
  exit 1
fi

echo "Update and firmware validation completed successfully."
