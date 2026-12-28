#!/usr/bin/env bash
set -euo pipefail

repo=${PORTFOLIO_REPO:-/var/lib/portfolio-admin/repo}
site=${PORTFOLIO_SITE:-/var/www/portfolio-site}
node=${PORTFOLIO_NODE:-/opt/portfolio-admin/node/bin/node}
checks=https://api.github.com/repos/Homelander3939/Portfolio/commits
releases="$site/releases"
mkdir -p "$releases"
exec 9>"$site/sync.lock"
flock -n 9 || exit 0

git -C "$repo" fetch --quiet origin main:refs/remotes/origin/main
commit=$(git -C "$repo" rev-parse origin/main)
if [[ $(readlink "$site/current" || true) == "releases/$commit" ]]; then
    exit 0
fi

# Articles and site text go live at once. When code changed since the live revision, wait
# until the Test workflow passes for this commit.
live=$(basename "$(readlink "$site/current" || true)")
code=(tools admin ops .github package.json package-lock.json assets/site.css assets/site.js)
if ! git -C "$repo" cat-file -e "$live^{commit}" 2>/dev/null ||
   ! git -C "$repo" diff --quiet "$live" "$commit" -- "${code[@]}"; then
    now=$(date +%s)
    waiting='' since=$now checked=0
    if [[ -f "$site/.waiting" ]]; then read -r waiting since checked < "$site/.waiting" || true; fi
    if [[ "$waiting" != "$commit" ]]; then since=$now checked=0; fi
    # GitHub allows 60 of these requests an hour without a key.
    if (( now - checked < 90 )); then exit 0; fi
    printf '%s %s %s\n' "$commit" "$since" "$now" > "$site/.waiting"
    result=$(curl -fsS --max-time 15 "$checks/$commit/check-runs?check_name=test" | "$node" -e '
        const run = JSON.parse(require("fs").readFileSync(0,"utf8")).check_runs[0]
        console.log(run?.status==="completed" ? run.conclusion : "pending")' || echo unknown)
    case "$result" in
        success) ;;
        pending|unknown)
            if (( now - since < 3600 )); then exit 0; fi
            echo "No test result for $commit after an hour. Publishing it without one." ;;
        *)
            echo "Kept the live revision because the tests ended with '$result' for $commit"
            exit 0 ;;
    esac
fi

build=$(mktemp -d "$releases/.build.XXXXXXXX")
link="$site/.current.$$"
trap 'rm -rf -- "$build"; rm -f -- "$link"' EXIT
paths=(index.html robots.txt sitemap.xml llms.txt llms-full.txt admin assets blog ka work)
if git -C "$repo" cat-file -e "$commit:uk/index.html"; then
    paths+=(uk)
fi
if git -C "$repo" cat-file -e "$commit:privacy/index.html"; then
    paths+=(privacy)
fi
if git -C "$repo" cat-file -e "$commit:consulting/index.html"; then
    paths+=(consulting)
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
# Browsers and search engines also ask for the icon at the root.
if [[ -f "$build/assets/favicon.ico" ]]; then cp "$build/assets/favicon.ico" "$build/favicon.ico"; fi
chmod 0755 "$build"
if [[ ! -d "$releases/$commit" ]]; then
    mv -T "$build" "$releases/$commit"
fi
rm -f "$site/.waiting"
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
