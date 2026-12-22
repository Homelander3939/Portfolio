#!/usr/bin/env bash
set -euo pipefail

repo=/var/lib/portfolio-admin/repo
site=/var/www/portfolio-site
releases="$site/releases"
mkdir -p "$releases"
exec 9>"$site/sync.lock"
flock -n 9 || exit 0

git -C "$repo" fetch --quiet origin main:refs/remotes/origin/main
commit=$(git -C "$repo" rev-parse origin/main)
if [[ $(readlink "$site/current" || true) == "releases/$commit" ]]; then
    exit 0
fi

build=$(mktemp -d "$releases/.build.XXXXXXXX")
link="$site/.current.$$"
trap 'rm -rf -- "$build"; rm -f -- "$link"' EXIT
paths=(index.html robots.txt sitemap.xml llms.txt llms-full.txt admin assets blog ka work)
if git -C "$repo" cat-file -e "$commit:uk/index.html"; then
    paths+=(uk)
fi
git -C "$repo" archive "$commit" "${paths[@]}" | tar -x -C "$build"
grep -Fq '<link rel="canonical" href="https://ananiadevsurashvili.com/">' "$build/index.html"
grep -Fq '<link rel="canonical" href="https://ananiadevsurashvili.com/ka/">' "$build/ka/index.html"
if [[ -d "$build/uk" ]]; then
    grep -Fq '<link rel="canonical" href="https://ananiadevsurashvili.com/uk/">' "$build/uk/index.html"
fi
grep -Fxq 'Sitemap: https://ananiadevsurashvili.com/sitemap.xml' "$build/robots.txt"
grep -Fq '"api":"https://ananiadevsurashvili.com/portfolio-api/"' "$build/admin/config.js"
printf '%s\n' "$commit" > "$build/portfolio-revision.txt"
chmod 0755 "$build"
if [[ ! -d "$releases/$commit" ]]; then
    mv -T "$build" "$releases/$commit"
fi
ln -s "releases/$commit" "$link"
mv -Tf "$link" "$site/current"
printf 'Published portfolio revision %s\n' "$commit"

# Retain recent releases so an interrupted refresh still has a rollback target.
find "$releases" -mindepth 1 -maxdepth 1 -regextype posix-extended -type d \
    -regex '.*/[0-9a-f]{40}' -printf '%T@ %f\n' | sort -nr | tail -n +7 |
    while read -r timestamp revision; do
        if [[ "$revision" != "$commit" ]]; then
            rm -rf -- "$releases/$revision"
        fi
    done
