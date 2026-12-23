#!/usr/bin/env bash
# Install only the dedicated Base12 Node runtime. Never change Snap, Docker or n8n.
set -Eeuo pipefail
umask 077
BASE_DIR=/opt/base12
NODE_VERSION=24.24.0
NODE_ARCH=x64
# Published by Node.js at https://nodejs.org/en/blog/release/v24.24.0
NODE_SHA256=e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17
WORK_DIR=
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
[[ ${1:-} != --help ]] || { printf '%s\n' 'Usage: bootstrap-vps.sh [--base-dir /opt/base12]'; exit 0; }
if (($#)); then
    [[ $# == 2 && $1 == --base-dir ]] || die 'Unknown option; use --help.'
    BASE_DIR=$2
fi
[[ $EUID -eq 0 ]] || die 'Run as root on the VPS.'
[[ $BASE_DIR =~ ^/[A-Za-z0-9._/-]+$ && $BASE_DIR != / && $BASE_DIR != */../* && $BASE_DIR != */.. ]] || die 'Use a simple absolute deployment directory.'
[[ $(uname -m) == x86_64 ]] || die 'This pinned archive is for the verified x86_64 VPS.'
for command in curl python3 install mktemp mv chmod chown env; do
    command -v "$command" >/dev/null || die "Required existing command is unavailable: $command"
done
SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
[[ -f $SCRIPT_DIR/release_support.py ]] || die 'The reviewed release_support.py helper is required.'
NODE_ROOT=$BASE_DIR/runtime/node-v$NODE_VERSION-linux-$NODE_ARCH
NODE_BINARY=$NODE_ROOT/bin/node
python3 -I - "$BASE_DIR" "$NODE_ROOT" <<'PY'
import pathlib, stat, sys
base, node = map(pathlib.Path, sys.argv[1:])
for path in [base, base / 'runtime', base / 'downloads', node]:
    if path.is_symlink():
        raise SystemExit('ERROR: Runtime directories must not be symbolic links.')
    if path.exists() and (not path.is_dir() or path.stat().st_uid != 0 or stat.S_IMODE(path.stat().st_mode) & 0o022):
        raise SystemExit('ERROR: Existing runtime directories must be root-owned and protected.')
if node.exists():
    for path in [node / 'bin', node / 'bin/node', node / 'lib', node / 'lib/node_modules', node / 'lib/node_modules/npm', node / 'lib/node_modules/npm/bin', node / 'lib/node_modules/npm/bin/npm-cli.js']:
        if not path.exists() or path.is_symlink() or path.stat().st_uid != 0 or stat.S_IMODE(path.stat().st_mode) & 0o022:
            raise SystemExit('ERROR: Existing dedicated Node files must be root-owned and protected.')
PY
if [[ -e $NODE_ROOT ]]; then
    [[ -x $NODE_BINARY && ! -L $NODE_BINARY && $(env -i "$NODE_BINARY" --version) == "v$NODE_VERSION" ]] || die 'An incomplete or different dedicated runtime requires inspection.'
    [[ $(env -i "$NODE_BINARY" -p 'process.platform + "/" + process.arch') == "linux/$NODE_ARCH" ]] || die 'The existing runtime architecture differs.'
    printf 'Dedicated Node %s is already present: %s\n' "$NODE_VERSION" "$NODE_BINARY"
    exit 0
fi
for directory in "$BASE_DIR" "$BASE_DIR/runtime" "$BASE_DIR/downloads"; do
    [[ -d $directory ]] || install -d -o root -g root -m 0755 "$directory"
done
WORK_DIR=$(mktemp -d "$BASE_DIR/.node-bootstrap.XXXXXX")
cleanup() {
    if [[ -n ${WORK_DIR:-} && $WORK_DIR == "$BASE_DIR"/.node-bootstrap.* && -d $WORK_DIR ]]; then
        rm -rf -- "$WORK_DIR"
    fi
}
trap cleanup EXIT
ARCHIVE_NAME=node-v$NODE_VERSION-linux-$NODE_ARCH.tar.xz
ARCHIVE=$BASE_DIR/downloads/$ARCHIVE_NAME
if [[ -L $ARCHIVE ]]; then
    die 'The cached archive must not be a symbolic link.'
fi
if [[ ! -f $ARCHIVE ]]; then
    curl --proto '=https' --proto-redir '=https' --tlsv1.2 --fail --silent --show-error --location \
        --connect-timeout 20 --max-time 300 --retry 2 \
        "https://nodejs.org/dist/v$NODE_VERSION/$ARCHIVE_NAME" -o "$WORK_DIR/$ARCHIVE_NAME"
    ARCHIVE=$WORK_DIR/$ARCHIVE_NAME
fi
python3 -I "$SCRIPT_DIR/release_support.py" extract --archive "$ARCHIVE" \
    --destination "$WORK_DIR/unpacked" --root "node-v$NODE_VERSION-linux-$NODE_ARCH" --sha256 "$NODE_SHA256"
NODE_CANDIDATE=$WORK_DIR/unpacked/node-v$NODE_VERSION-linux-$NODE_ARCH
[[ $(env -i "$NODE_CANDIDATE/bin/node" --version) == "v$NODE_VERSION" ]] || die 'Downloaded Node version differs.'
[[ $(env -i "$NODE_CANDIDATE/bin/node" -p 'process.platform + "/" + process.arch') == "linux/$NODE_ARCH" ]] || die 'Downloaded Node architecture differs.'
python3 -I - "$NODE_CANDIDATE" <<'PY'
import os, pathlib, sys
root = pathlib.Path(sys.argv[1])
for path in [root, *root.rglob('*')]:
    if not path.is_symlink():
        os.chown(path, 0, 0)
        if path.is_dir():
            path.chmod(0o755)
        else:
            path.chmod(0o755 if os.access(path, os.X_OK) else 0o644)
PY
if [[ $ARCHIVE == "$WORK_DIR/$ARCHIVE_NAME" ]]; then
    install -o root -g root -m 0600 "$ARCHIVE" "$BASE_DIR/downloads/$ARCHIVE_NAME"
fi
mv -- "$NODE_CANDIDATE" "$NODE_ROOT"
printf 'Dedicated Node %s prepared: %s\n' "$NODE_VERSION" "$NODE_BINARY"
printf 'Verified official archive: %s\nSHA256: %s\n' "$BASE_DIR/downloads/$ARCHIVE_NAME" "$NODE_SHA256"
