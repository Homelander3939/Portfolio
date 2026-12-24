#!/usr/bin/env bash
# Bring the Oracle server up to date with main: admin API, publishing script, services and nginx.
# Run as root:
#   sudo -u portfolio-admin git -C /var/lib/portfolio-admin/repo pull --ff-only
#   sudo bash /var/lib/portfolio-admin/repo/ops/update-server.sh
# It keeps a copy of every file it replaces and puts the old version back when a check fails.
set -euo pipefail

if [[ $EUID -ne 0 ]]; then echo 'Run this with sudo.' >&2; exit 1; fi
repo=/var/lib/portfolio-admin/repo
node=/opt/portfolio-admin/node/bin
lib=/usr/local/lib/portfolio
saved=/var/backups/portfolio-server/$(date +%Y%m%d-%H%M%S)
as_admin() { sudo -u portfolio-admin env PATH="$node:$PATH" HOME=/var/lib/portfolio-admin "$@"; }

replaced=()
install_file() { # source, destination, mode
    if [[ -e "$2" ]] && cmp -s "$1" "$2"; then return; fi
    mkdir -p "$saved$(dirname "$2")"
    if [[ -e "$2" ]]; then cp -a "$2" "$saved$2"; fi
    install -m "$3" "$1" "$2"
    replaced+=("$2")
    echo "Updated $2"
}
restore() {
    for file in "${replaced[@]}"; do
        if [[ -e "$saved$file" ]]; then cp -a "$saved$file" "$file"; else rm -f "$file"; fi
    done
    systemctl daemon-reload
}
fail() {
    echo "$1 Putting the previous files back." >&2
    restore
    # The pull before this script left the earlier version of the API in ORIG_HEAD.
    if [[ ${2:-} == api ]] && as_admin git -C "$repo" merge-base --is-ancestor ORIG_HEAD HEAD 2>/dev/null; then
        as_admin git -C "$repo" reset --quiet --keep ORIG_HEAD
        echo "The admin API is back on $(as_admin git -C "$repo" rev-parse --short HEAD)." >&2
    fi
    systemctl restart portfolio-admin.service || true
    if nginx -t 2>/dev/null; then systemctl reload nginx; fi
    exit 1
}

# The live nginx file must be one that this repository contained, so no change made on the server is lost.
mapfile -t found < <(grep -RlE '^\s*server_name\s+ananiadevsurashvili\.com;' /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null || true)
if [[ ${#found[@]} -ne 1 ]]; then echo "Expected one nginx file for the site, found ${#found[@]}: ${found[*]}" >&2; exit 1; fi
site_conf=$(readlink -f "${found[0]}")
known=$(as_admin git -C "$repo" hash-object "$site_conf")
matched=no
while read -r revision; do
    if [[ $(as_admin git -C "$repo" rev-parse "$revision:ops/portfolio-site.nginx.conf" 2>/dev/null) == "$known" ]]; then matched=yes; break; fi
done < <(as_admin git -C "$repo" log --format=%H -- ops/portfolio-site.nginx.conf)
if [[ $matched != yes && ${1:-} != --replace-nginx ]]; then
    echo "$site_conf was changed on the server. Nothing was updated. Differences from the new file:" >&2
    diff -u "$site_conf" "$repo/ops/portfolio-site.nginx.conf" >&2 || true
    echo 'Move those changes into the repository, or run again with --replace-nginx.' >&2
    exit 1
fi

if ! as_admin "$node/npm" --prefix "$repo" ls --omit=dev --depth=0 >/dev/null 2>&1; then
    (cd "$repo" && as_admin "$node/npm" ci --omit=dev)
fi

systemctl stop portfolio-site-sync.timer
trap 'systemctl start portfolio-site-sync.timer' EXIT
install_file "$repo/ops/sync-portfolio-site.sh" "$lib/sync-portfolio-site.sh" 0755
for unit in portfolio-admin.service portfolio-site-sync.service portfolio-site-sync.timer; do
    install_file "$repo/ops/$unit" "/etc/systemd/system/$unit" 0644
done
install_file "$repo/ops/portfolio-api.nginx.conf" /etc/nginx/snippets/portfolio-api.conf 0644
install_file "$repo/ops/portfolio-site.nginx.conf" "$site_conf" 0644

nginx -t || fail 'nginx rejected its new configuration.'
systemctl daemon-reload
systemctl restart portfolio-admin.service || fail 'The admin API did not restart.' api
healthy=no
for _ in $(seq 20); do
    if curl -fsS --max-time 3 http://127.0.0.1:4328/health >/dev/null 2>&1; then healthy=yes; break; fi
    sleep 1
done
[[ $healthy == yes ]] || fail 'The admin API did not start.' api
systemctl reload nginx
systemctl start portfolio-site-sync.service
echo "Done. Running $(as_admin git -C "$repo" rev-parse --short HEAD). Replaced files are kept in $saved"
