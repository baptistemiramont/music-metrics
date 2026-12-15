#!/usr/bin/env bash
# Installs the configuration of the VPS's Docker daemon (docker-daemon.json),
# which every project on the host shares: a size limit on the logs of each
# container, and live-restore, which keeps the containers running while the
# daemon restarts. Run by the deploy workflow as root. Docker is only reloaded
# and restarted when the configuration changed. The log limit applies to the
# containers created after that: the others keep theirs until they are
# recreated.
set -euo pipefail

CONFIG=/etc/docker/daemon.json
HERE="$(cd "$(dirname "$0")" && pwd)"
WANTED="$HERE/docker-daemon.json"

# Docker runs with this configuration when the file is the same and not newer
# than the daemon, to the second. A newer one was left by a run that stopped
# before the restart: this run finishes it.
if cmp -s "$WANTED" "$CONFIG"; then
    started="$(date -d "$(systemctl show docker --property=ActiveEnterTimestamp --value)" +%s)"
    if [ "$(stat -c %Y "$CONFIG")" -le "$started" ]; then
        exit 0
    fi
fi

dockerd --validate --config-file "$WANTED"

live_restore() {
    docker info --format '{{.LiveRestoreEnabled}}'
}

previous=""
if [ -e "$CONFIG" ]; then
    previous="$(mktemp)"
    cp -p "$CONFIG" "$previous"
fi

# Some containers on the host have no restart policy: a restart without
# live-restore would leave them stopped. A reload turns it on, and stops
# nothing.
running="$(docker ps --quiet --no-trunc)"
install -m 644 "$WANTED" "$CONFIG"
systemctl reload docker
for _ in $(seq 10); do
    [ "$(live_restore)" = "true" ] && break
    sleep 1
done
if [ "$(live_restore)" != "true" ]; then
    if [ -n "$previous" ]; then
        install -p -m 644 "$previous" "$CONFIG"
    else
        rm -f "$CONFIG"
    fi
    systemctl reload docker
    echo "Docker did not turn live-restore on, its previous configuration is back" >&2
    exit 1
fi

# The log options are only read when the daemon starts. systemd refuses a
# start that follows others too closely: it is tried once more after clearing
# them. Meanwhile, live-restore keeps the containers running. systemd returns
# once Docker is ready.
if ! systemctl restart docker; then
    systemctl reset-failed docker
    systemctl start docker
fi
docker info > /dev/null

# A container live-restore could not keep running is started again.
status=0
for id in $running; do
    if [ "$(docker inspect --format '{{.State.Running}}' "$id" 2> /dev/null)" = "false" ]; then
        name="$(docker inspect --format '{{.Name}}' "$id")"
        echo "Starting ${name#/} again" >&2
        docker start "$id" > /dev/null || status=1
    fi
done
exit "$status"
