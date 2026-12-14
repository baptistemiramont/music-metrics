#!/usr/bin/env bash
# Installs the nginx site of music-metrics.baptistemiramont.fr and gets its
# certificate on the first run. Run by the deploy workflow as root on the VPS.
# A later deployment only reloads nginx when site.nginx changed, and certbot's
# timer renews the certificate, reloading nginx so that it serves the new one.
set -euo pipefail

DOMAIN=music-metrics.baptistemiramont.fr
SITE="/etc/nginx/sites-available/$DOMAIN"
ENABLED="/etc/nginx/sites-enabled/$DOMAIN"
HERE="$(cd "$(dirname "$0")" && pwd)"

# Puts the given site in place and reloads nginx. A site nginx refuses is
# rolled back before failing: left enabled, it would break the next reload of
# every other site on the host.
put_site() {
    local previous=""
    if [ -e "$SITE" ]; then
        previous="$(mktemp)"
        cp "$SITE" "$previous"
    fi
    install -m 644 "$1" "$SITE"
    ln -sfn "$SITE" "$ENABLED"
    if ! nginx -t; then
        if [ -n "$previous" ]; then
            install -m 644 "$previous" "$SITE"
        else
            rm -f "$ENABLED" "$SITE"
        fi
        echo "nginx refused the site of $DOMAIN, the previous one is back" >&2
        exit 1
    fi
    systemctl reload nginx
}

if [ ! -e "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    # The full site does not load without its certificate: a plain HTTP site
    # answers the ACME challenge first.
    bootstrap="$(mktemp)"
    cat > "$bootstrap" << EOF
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    location /.well-known/acme-challenge/ {
        root /var/www/html;
        try_files \$uri =404;
    }
}
EOF
    put_site "$bootstrap"
    # The Let's Encrypt account of the other sites on the host is reused. The
    # deploy hook is kept for every renewal: nginx holds the old certificate
    # until it reloads, and the host has no renewal hook of its own.
    certbot certonly --webroot -w /var/www/html -d "$DOMAIN" --non-interactive --agree-tos \
        --deploy-hook "systemctl reload nginx"
fi

if ! cmp -s "$HERE/site.nginx" "$SITE"; then
    put_site "$HERE/site.nginx"
fi
