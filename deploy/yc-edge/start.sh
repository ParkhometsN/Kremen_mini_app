#!/bin/sh
set -eu
cd /opt/kremen-yc-edge
image=$(cat image)
docker network create kremen-yc-private
docker run -d --name kremen-yc-edge --restart unless-stopped \
 --network kremen-yc-private --memory 144m --cpus 0.45 --pids-limit 80 \
 --read-only --cap-drop ALL --security-opt no-new-privileges --user 1000:1000 \
 --log-opt max-size=4m --log-opt max-file=2 \
 -p 80:80 -p 443:443 -v "$PWD/Caddyfile:/etc/caddy/Caddyfile:ro" \
 -v "$PWD/keys:/run/keys:ro" -v "$PWD/data:/data" -v "$PWD/config:/config" \
 "$image" caddy run --config /etc/caddy/Caddyfile --envfile /run/keys
