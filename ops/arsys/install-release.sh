#!/usr/bin/env bash
# Offline, inactive installation only. No packages, DNS, TLS, cron or Docker changes.
set -Eeuo pipefail
umask 077

APP_USER=base12
SOURCE_REPO=/home/base12/base12academy-web
BASE_DIR=/opt/base12
ENV_FILE=/etc/base12/base12.env
RELEASE_ARCHIVE=
RELEASE_SHA256=
NODE_ARCHIVE=
NODE_SHA256=
SELECT_CURRENT=no
WORK_DIR=

die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
usage() {
    cat <<'USAGE'
Usage: install-release.sh --archive FILE --sha256 HASH [options]
  --node-archive FILE --node-sha256 HASH  Verified official Node 24.24.0 archive,
                                       required if the dedicated runtime is absent.
  --source-repo DIR                     Existing checked-out VPS repository.
  --base-dir DIR                        Default /opt/base12; separate from source.
  --env-file FILE                       Default /etc/base12/base12.env.
  --app-user USER                       Default base12; must already exist, non-root.
  --select-current                     Explicitly select this candidate if a current
                                       symlink already exists and service is inactive.
The installer NEVER starts or enables the application, nginx, timers or cron jobs.
USAGE
}

while (($#)); do
    case "$1" in
        --archive|--sha256|--node-archive|--node-sha256|--source-repo|--base-dir|--env-file|--app-user)
            (($# >= 2)) || die "Missing option value."
            case "$1" in
                --archive) RELEASE_ARCHIVE=$2 ;;
                --sha256) RELEASE_SHA256=$2 ;;
                --node-archive) NODE_ARCHIVE=$2 ;;
                --node-sha256) NODE_SHA256=$2 ;;
                --source-repo) SOURCE_REPO=$2 ;;
                --base-dir) BASE_DIR=$2 ;;
                --env-file) ENV_FILE=$2 ;;
                --app-user) APP_USER=$2 ;;
            esac
            shift 2 ;;
        --select-current) SELECT_CURRENT=yes; shift ;;
        --help|-h) usage; exit 0 ;;
        *) die "Unknown option; use --help." ;;
    esac
done

[[ $EUID -eq 0 ]] || die "Run as root on the VPS."
[[ -n $RELEASE_ARCHIVE && $RELEASE_SHA256 =~ ^[a-f0-9]{64}$ ]] || die "Release archive and trusted SHA-256 are required."
[[ $APP_USER =~ ^[a-z_][a-z0-9_-]*$ ]] || die "Invalid application user."
for path in "$SOURCE_REPO" "$BASE_DIR" "$ENV_FILE"; do
    [[ $path =~ ^/[A-Za-z0-9._/-]+$ && $path != / && $path != */../* && $path != */.. ]] || die "Use simple absolute deployment paths."
done
for command in python3 git runuser systemctl ss install mktemp mv cp chmod chown getent id realpath cmp ln mkdir env rm; do
    command -v "$command" >/dev/null || die "Required existing command is unavailable: $command"
done
[[ -x /usr/bin/python3 ]] || die "The system Python interpreter is unavailable."
[[ -f $RELEASE_ARCHIVE ]] || die "Release archive is missing."
[[ $(id -u "$APP_USER") -ne 0 ]] || die "The application user must be non-root."
APP_GROUP=$(id -gn "$APP_USER")
[[ $(runuser -u "$APP_USER" -- git -C "$SOURCE_REPO" rev-parse --is-inside-work-tree 2>/dev/null) == true ]] || die "Existing Git checkout or worktree is missing; nothing will be cloned."
SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
for file in release_support.py validate-env.py capture-env.py production-env-names.json required-env-names.json base12.service.in nginx-base12.conf.in; do
    [[ -f $SCRIPT_DIR/$file ]] || die "Migration helper is missing: $file"
done
python3 - "$SOURCE_REPO" "$BASE_DIR" "$ENV_FILE" <<'PY'
import pathlib, stat, sys
source, base, env = map(pathlib.Path, sys.argv[1:])
if base.resolve().is_relative_to(source.resolve()) or source.resolve().is_relative_to(base.resolve()):
    raise SystemExit('ERROR: Keep the release directory separate from the original repository.')
for path in [base, base / 'releases', base / 'runtime', base / 'ops', env.parent]:
    if path.is_symlink():
        raise SystemExit('ERROR: Deployment root directories must not be symbolic links.')
    if path.exists() and (not path.is_dir() or path.stat().st_uid != 0 or stat.S_IMODE(path.stat().st_mode) & 0o022):
        raise SystemExit('ERROR: Existing deployment directories must be root-owned and not writable by other users.')
os_data = {}
for line in pathlib.Path('/etc/os-release').read_text().splitlines():
    if '=' in line:
        key, value = line.split('=', 1)
        os_data[key] = value.strip('"')
if os_data.get('ID') != 'ubuntu' or os_data.get('VERSION_ID') != '24.04':
    raise SystemExit('ERROR: This installation was prepared for Ubuntu 24.04.')
PY

ACTIVE_STATE=$(systemctl show base12.service --property=ActiveState --value 2>/dev/null || true)
case "$ACTIVE_STATE" in active|activating|reloading|deactivating) die "An existing Base12 service is in use; it will not be replaced." ;; esac
ENABLED_STATE=$(systemctl is-enabled base12.service 2>/dev/null || true)
case "$ENABLED_STATE" in enabled|enabled-runtime|linked|linked-runtime|masked|masked-runtime) die "An existing enabled or masked Base12 service requires review first." ;; esac
DROP_INS=$(systemctl show base12.service --property=DropInPaths --value 2>/dev/null || true)
[[ -z $DROP_INS ]] || die "Existing Base12 systemd overrides require review first."
LISTENERS=$(ss -H -ltn 'sport = :3000')
[[ -z $LISTENERS ]] || die "Port 3000 is already occupied; no existing process will be stopped."

METADATA=$(python3 "$SCRIPT_DIR/release_support.py" inspect --archive "$RELEASE_ARCHIVE" --sha256 "$RELEASE_SHA256")
mapfile -t FIELDS <<< "$METADATA"
[[ ${#FIELDS[@]} -ge 7 ]] || die "Incomplete verified release metadata."
RELEASE_ID=${FIELDS[0]}
SOURCE_COMMIT=${FIELDS[1]}
PUBLIC_TREE=${FIELDS[2]}
NODE_VERSION=${FIELDS[3]}
NODE_ARCH=${FIELDS[4]}
UNPACKED_BYTES=${FIELDS[5]}
BUILD_GLIBC=${FIELDS[6]}
NODE_ROOT=$BASE_DIR/runtime/node-v$NODE_VERSION-linux-$NODE_ARCH
NODE_BINARY=$NODE_ROOT/bin/node
TARGET_RELEASE=$BASE_DIR/releases/$RELEASE_ID
[[ ! -e $TARGET_RELEASE && ! -L $TARGET_RELEASE ]] || die "This release ID already exists; it will not be overwritten."
if [[ -e $NODE_ROOT || -L $NODE_ROOT ]]; then
    python3 - "$NODE_ROOT" <<'PY'
import pathlib, stat, sys
root = pathlib.Path(sys.argv[1])
for path in [root, root / 'bin', root / 'bin/node']:
    if path.is_symlink() or not path.exists():
        raise SystemExit('ERROR: Existing Node runtime paths must exist and must not be symbolic links.')
    info = path.stat()
    if info.st_uid != 0 or stat.S_IMODE(info.st_mode) & 0o022:
        raise SystemExit('ERROR: Existing Node runtime must be root-owned and protected before execution.')
PY
fi

ASSET_COMMIT=$(runuser -u "$APP_USER" -- git -C "$SOURCE_REPO" rev-parse HEAD)
ACTUAL_PUBLIC_TREE=$(runuser -u "$APP_USER" -- git -C "$SOURCE_REPO" rev-parse "$ASSET_COMMIT:public")
[[ $ACTUAL_PUBLIC_TREE == "$PUBLIC_TREE" ]] || die "The tracked public asset tree differs."
runuser -u "$APP_USER" -- git -C "$SOURCE_REPO" diff --quiet "$ASSET_COMMIT" -- public || die "Tracked public assets have local edits."
UNTRACKED_PUBLIC=$(runuser -u "$APP_USER" -- git -C "$SOURCE_REPO" ls-files --others --exclude-standard -- public)
[[ -z $UNTRACKED_PUBLIC ]] || die "Untracked public assets require review before installation."
python3 - "$NODE_ARCH" "$BUILD_GLIBC" "$BASE_DIR" "$UNPACKED_BYTES" "$SOURCE_REPO/public" <<'PY'
import pathlib, platform, shutil, sys
arch, glibc, base, release_bytes, public = sys.argv[1:]
if {'x86_64': 'x64', 'aarch64': 'arm64'}.get(platform.machine()) != arch:
    raise SystemExit('ERROR: Runtime architecture differs from the build.')
name, host_libc = platform.libc_ver()
version = lambda value: tuple(int(p) for p in value.split('.'))
if name != 'glibc' or not glibc or version(host_libc) < version(glibc):
    raise SystemExit('ERROR: The build libc is incompatible with this VPS.')
parent = pathlib.Path(base)
while not parent.exists():
    parent = parent.parent
public_bytes = sum(p.stat().st_size for p in pathlib.Path(public).rglob('*') if p.is_file() and not p.is_symlink())
required = int(release_bytes) + 2 * public_bytes + 1024 * 1024 * 1024
if shutil.disk_usage(parent).free < required:
    raise SystemExit('ERROR: Insufficient space for release, copied assets, runtime and safety margin.')
PY
if [[ ! -x $NODE_BINARY ]]; then
    [[ -n $NODE_ARCHIVE && -f $NODE_ARCHIVE && $NODE_SHA256 =~ ^[a-f0-9]{64}$ ]] || die "Supply the verified official Node archive and trusted checksum; no download or package install is performed."
    [[ ! -e $NODE_ROOT && ! -L $NODE_ROOT ]] || die "An incomplete dedicated Node directory requires inspection."
fi

for directory in "$BASE_DIR" "$BASE_DIR/releases" "$BASE_DIR/runtime" "$BASE_DIR/ops"; do
    if [[ ! -d $directory ]]; then
        install -d -o root -g root -m 0755 "$directory"
    fi
done
if [[ ! -d $(dirname -- "$ENV_FILE") ]]; then
    install -d -o root -g root -m 0700 "$(dirname -- "$ENV_FILE")"
fi
WORK_DIR=$(mktemp -d "$BASE_DIR/.install-$RELEASE_ID.XXXXXX")
cleanup() {
    if [[ -n ${WORK_DIR:-} && $WORK_DIR == "$BASE_DIR"/.install-* && -d $WORK_DIR ]]; then
        rm -rf -- "$WORK_DIR"
    fi
}
trap cleanup EXIT

python3 "$SCRIPT_DIR/release_support.py" extract --archive "$RELEASE_ARCHIVE" --destination "$WORK_DIR/application" --root base12-release --sha256 "$RELEASE_SHA256"
python3 "$SCRIPT_DIR/release_support.py" verify --directory "$WORK_DIR/application/base12-release"
runuser -u "$APP_USER" -- git -C "$SOURCE_REPO" archive --format=tar "$ASSET_COMMIT" public > "$WORK_DIR/public.tar"
python3 "$SCRIPT_DIR/release_support.py" extract --archive "$WORK_DIR/public.tar" --destination "$WORK_DIR/public-export" --root public
mv -- "$WORK_DIR/public-export/public" "$WORK_DIR/application/base12-release/public"

if [[ ! -x $NODE_BINARY ]]; then
    python3 "$SCRIPT_DIR/release_support.py" extract --archive "$NODE_ARCHIVE" --destination "$WORK_DIR/node" --root "node-v$NODE_VERSION-linux-$NODE_ARCH" --sha256 "$NODE_SHA256"
    NODE_CANDIDATE=$WORK_DIR/node/node-v$NODE_VERSION-linux-$NODE_ARCH
    [[ $(env -i "$NODE_CANDIDATE/bin/node" --version) == "v$NODE_VERSION" ]] || die "The supplied Node binary version differs."
    [[ $(env -i "$NODE_CANDIDATE/bin/node" -p 'process.platform + "/" + process.arch') == "linux/$NODE_ARCH" ]] || die "The supplied Node runtime platform differs."
    python3 - "$NODE_CANDIDATE" <<'PY'
import os, pathlib, sys
root = pathlib.Path(sys.argv[1])
for path in [root, *root.rglob('*')]:
    if path.is_dir() and not path.is_symlink():
        path.chmod(0o755)
    if not path.is_symlink():
        os.chown(path, 0, 0)
PY
    mv -- "$NODE_CANDIDATE" "$NODE_ROOT"
fi
[[ ! -L $NODE_ROOT && ! -L $NODE_BINARY && $(env -i "$NODE_BINARY" --version) == "v$NODE_VERSION" ]] || die "Dedicated Node runtime verification failed."
[[ $(env -i "$NODE_BINARY" -p 'process.platform + "/" + process.arch') == "linux/$NODE_ARCH" ]] || die "Dedicated Node runtime architecture differs."

python3 - "$SCRIPT_DIR/base12.service.in" "$WORK_DIR/base12.service" "$BASE_DIR" "$ENV_FILE" "$APP_USER" "$APP_GROUP" "$NODE_BINARY" <<'PY'
import pathlib, re, sys
source, target, base, env, user, group, node = sys.argv[1:]
text = pathlib.Path(source).read_text()
for key, value in {'BASE_DIR': base, 'ENV_FILE': env, 'APP_USER': user, 'APP_GROUP': group, 'NODE_BINARY': node}.items():
    text = text.replace('@' + key + '@', value)
if re.search(r'@[A-Z_]+@', text):
    raise SystemExit('ERROR: Unresolved service template field.')
pathlib.Path(target).write_text(text)
PY
if [[ -e /etc/systemd/system/base12.service ]]; then
    cmp -s "$WORK_DIR/base12.service" /etc/systemd/system/base12.service || die "An existing different Base12 unit will not be overwritten."
fi
if [[ -e $BASE_DIR/current && ! -L $BASE_DIR/current ]]; then
    die "The current release path exists and is not a symbolic link."
fi

chown -hR root:"$APP_GROUP" "$WORK_DIR/application/base12-release"
python3 - "$WORK_DIR/application/base12-release" <<'PY'
import pathlib, sys
root = pathlib.Path(sys.argv[1])
for path in [root, *root.rglob('*')]:
    if path.is_dir() and not path.is_symlink():
        path.chmod(0o755)
PY
mkdir -p "$WORK_DIR/application/base12-release/.next/cache"
chown -hR "$APP_USER:$APP_GROUP" "$WORK_DIR/application/base12-release/.next"
python3 - "$WORK_DIR/application/base12-release/installation.json" "$ASSET_COMMIT" "$PUBLIC_TREE" "$RELEASE_SHA256" <<'PY'
import datetime, json, pathlib, sys
path, asset_commit, public_tree, archive_sha = sys.argv[1:]
pathlib.Path(path).write_text(json.dumps({
    'installed_at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'asset_source_commit': asset_commit,
    'public_tree': public_tree,
    'release_archive_sha256': archive_sha,
    'activation': 'not started or enabled by installer'
}, indent=2) + '\n')
PY
mv -- "$WORK_DIR/application/base12-release" "$TARGET_RELEASE"
for helper in release_support.py validate-env.py capture-env.py production-env-names.json required-env-names.json; do
    install -o root -g root -m 0644 "$SCRIPT_DIR/$helper" "$BASE_DIR/ops/$helper"
done
install -o root -g root -m 0644 "$WORK_DIR/base12.service" /etc/systemd/system/base12.service
install -o root -g root -m 0600 "$SCRIPT_DIR/nginx-base12.conf.in" "$(dirname -- "$ENV_FILE")/nginx-base12.conf.in"

SELECTED=no
if [[ ! -e $BASE_DIR/current && ! -L $BASE_DIR/current ]] || [[ $SELECT_CURRENT == yes ]]; then
    ln -s "$TARGET_RELEASE" "$WORK_DIR/current"
    mv -Tf -- "$WORK_DIR/current" "$BASE_DIR/current"
    SELECTED=yes
fi
systemctl daemon-reload

printf 'Release installed inactive: %s\n' "$RELEASE_ID"
printf 'Current release selected: %s\n' "$SELECTED"
printf 'Dedicated Node runtime: %s\n' "$NODE_BINARY"
if [[ -f $ENV_FILE ]] && python3 "$BASE_DIR/ops/validate-env.py" --manifest "$TARGET_RELEASE/release.json" --env-file "$ENV_FILE"; then
    printf 'Private environment metadata passed. External integrations remain unverified.\n'
else
    printf 'Private environment is absent or incomplete. The application remains inactive.\n'
fi
printf 'No service was started or enabled. nginx, TLS, DNS, cron, Docker, n8n, Snap and Vercel were not changed.\n'
