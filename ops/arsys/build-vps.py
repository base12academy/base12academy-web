#!/usr/bin/env python3
"""Build the reviewed Base12 checkout with four public settings and a bounded cgroup.

Run with /usr/bin/python3 -I as root. No application code runs as root. The private
runtime file is never sourced, copied into the checkout, or inherited by npm.
"""
import argparse
import base64
import json
import os
import pwd
import re
import shlex
import shutil
import stat
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.parse import urlsplit

PUBLIC_NAMES = (
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
    "NEXT_PUBLIC_SITE_URL",
)
DOTENV_NAMES = (".env", ".env.local", ".env.production", ".env.production.local")
SYSTEM_ENV = {"PATH": "/usr/sbin:/usr/bin:/sbin:/bin", "LANG": "C.UTF-8", "LC_ALL": "C.UTF-8"}


def fail(message):
    raise SystemExit("ERROR: " + message)


def private_file(path):
    descriptor = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    info = os.fstat(descriptor)
    if not stat.S_ISREG(info.st_mode) or info.st_uid != 0 or stat.S_IMODE(info.st_mode) != 0o600:
        os.close(descriptor)
        fail("The configuration must be a regular root-owned file with mode 0600.")
    return os.fdopen(descriptor, "r", encoding="utf-8")


def read_public_from_runtime(path):
    public = {}
    with private_file(path) as stream:
        for line in stream:
            if "=" not in line or line.lstrip().startswith(("#", ";")):
                continue
            name, raw = line.split("=", 1)
            name = name.strip()
            if name not in PUBLIC_NAMES:
                continue
            if name in public:
                fail("Duplicated public variable: " + name)
            parts = shlex.split(raw.strip(), comments=False, posix=True)
            if len(parts) != 1 or not parts[0] or any(ord(char) < 33 or ord(char) == 127 for char in parts[0]):
                fail("Missing or invalid public variable: " + name)
            public[name] = parts[0]
    validate_public(public)
    return public


def validate_public(public):
    if not isinstance(public, dict) or set(public) != set(PUBLIC_NAMES) or any(not isinstance(value, str) or not value or any(ord(char) < 33 or ord(char) == 127 for char in value) for value in public.values()):
        fail("All four required public variables must be present; no other keys are accepted.")
    try:
        site = urlsplit(public["NEXT_PUBLIC_SITE_URL"])
        supabase = urlsplit(public["NEXT_PUBLIC_SUPABASE_URL"])
        if site.scheme != "https" or site.hostname not in ("base12academy.es", "www.base12academy.es") or site.username or site.password or site.port not in (None, 443) or site.path not in ("", "/") or site.query or site.fragment:
            fail("NEXT_PUBLIC_SITE_URL must be the final Base12 HTTPS origin.")
        if supabase.scheme != "https" or not supabase.hostname or supabase.username or supabase.password or supabase.port not in (None, 443) or supabase.path not in ("", "/") or supabase.query or supabase.fragment:
            fail("NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS project origin.")
    except ValueError:
        fail("A public URL is malformed.")
    key = public["NEXT_PUBLIC_SUPABASE_ANON_KEY"]
    if not key.startswith("sb_publishable_"):
        try:
            parts = key.split(".")
            if len(parts) != 3:
                raise ValueError()
            payload = json.loads(base64.urlsafe_b64decode(parts[1] + "=" * (-len(parts[1]) % 4)))
            if not isinstance(payload, dict) or payload.get("role") != "anon":
                raise ValueError()
        except (ValueError, KeyError, TypeError):
            fail("The browser key must be a Supabase publishable key or an anon-role JWT, never a server key.")


def run_as_user(command, account, repository=None):
    return subprocess.run(command, cwd=repository, env=SYSTEM_ENV, user=account.pw_uid,
                          group=account.pw_gid, extra_groups=[], check=True,
                          text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout.strip()


def write_public_snapshot(path, public):
    parent = path.parent
    info = parent.stat()
    if parent.is_symlink() or info.st_uid != 0 or stat.S_IMODE(info.st_mode) & 0o022:
        fail("The public snapshot directory must be protected and owned by root.")
    if path.is_symlink():
        fail("The public snapshot must not be a symbolic link.")
    descriptor, temporary = tempfile.mkstemp(prefix=".build-public-", dir=parent)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as stream:
            os.fchmod(stream.fileno(), 0o600)
            json.dump(public, stream, sort_keys=True)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def preflight(args, account):
    repository = Path(args.repo).resolve(strict=True)
    node = Path(args.node_binary)
    npm = node.parent.parent / "lib/node_modules/npm/bin/npm-cli.js"
    if account.pw_uid == 0 or repository.stat().st_uid != account.pw_uid:
        fail("The existing checkout must belong to the non-administrator application user.")
    if not re.fullmatch(r"[a-f0-9]{40}", args.expected_commit):
        fail("Supply the exact reviewed source commit.")
    if any((repository / name).exists() or (repository / name).is_symlink() for name in DOTENV_NAMES):
        fail("Auto-loaded .env files exist in the checkout. Move them out securely before building.")
    current = run_as_user(["/usr/bin/git", "rev-parse", "HEAD"], account, repository)
    if current != args.expected_commit:
        fail("The checked-out commit differs from the reviewed migration commit.")
    run_as_user(["/usr/bin/git", "diff", "--quiet", "HEAD", "--"], account, repository)
    if run_as_user(["/usr/bin/git", "ls-files", "--others", "--exclude-standard"], account, repository):
        fail("Untracked source files require review before building the pinned commit.")
    if (repository / ".npmrc").exists() or (repository / ".npmrc").is_symlink():
        fail("A project npm configuration requires review before the isolated build.")
    package = json.loads((repository / "package.json").read_text())
    lock = json.loads((repository / "package-lock.json").read_text())
    if package.get("dependencies", {}).get("next") != "16.5.3" or lock.get("packages", {}).get("node_modules/next", {}).get("version") != "16.5.3":
        fail("This launcher only builds the reviewed Next.js 16.5.3 candidate.")
    if "BASE12_BUILD_LOW_MEMORY" not in (repository / "next.config.ts").read_text():
        fail("The reviewed low-memory Next configuration is absent.")
    for path in (node, npm):
        info = path.stat()
        if path.is_symlink() or not stat.S_ISREG(info.st_mode) or info.st_uid != 0 or stat.S_IMODE(info.st_mode) & 0o022:
            fail("The dedicated Node runtime must be root-owned and protected.")
    global_npm_config = node.parent.parent / "etc/npmrc"
    if global_npm_config.exists() or global_npm_config.is_symlink():
        fail("The dedicated Node installation contains an unexpected global npm configuration.")
    if run_as_user([str(node), "--version"], account) != "v24.24.0":
        fail("The dedicated runtime must be Node 24.24.0.")
    if not args.install:
        installed = json.loads((repository / "node_modules/next/package.json").read_text())
        if installed.get("version") != "16.5.3":
            fail("Dependencies differ. Use --install to apply the reviewed lock with npm ci.")
    if shutil.disk_usage(repository).free < 6 * 1024**3:
        fail("Less than 6 GiB is free for dependencies, compilation and packaging.")
    memory = {}
    for line in Path("/proc/meminfo").read_text().splitlines():
        key, value = line.split(":", 1)
        memory[key] = int(value.strip().split()[0]) * 1024
    if memory.get("MemAvailable", 0) < 2600 * 1024**2:
        fail("Less than 2600 MiB is currently available. Reassess resources before building.")
    controllers = Path("/sys/fs/cgroup/cgroup.controllers").read_text().split()
    if not {"memory", "cpu"}.issubset(controllers):
        fail("cgroup v2 memory and CPU controllers are required.")
    public = read_public_from_runtime(args.env_file)
    return repository, node, npm, public


def worker(args, account):
    with private_file(args.public_env_file) as stream:
        public = json.load(stream)
    validate_public(public)
    repository = Path(args.repo).resolve(strict=True)
    if any((repository / name).exists() or (repository / name).is_symlink() for name in DOTENV_NAMES):
        fail("An auto-loaded .env file appeared in the checkout; build blocked.")
    node = Path(args.node_binary)
    npm = node.parent.parent / "lib/node_modules/npm/bin/npm-cli.js"
    environment = {
        **SYSTEM_ENV,
        **public,
        "PATH": str(node.parent) + ":/usr/bin:/bin",
        "HOME": account.pw_dir,
        "USER": account.pw_name,
        "LOGNAME": account.pw_name,
        "NODE_ENV": "production",
        "NODE_OPTIONS": "--max-old-space-size=1536",
        "NEXT_TELEMETRY_DISABLED": "1",
        "BASE12_BUILD_LOW_MEMORY": "1",
        "npm_config_userconfig": "/dev/null",
        "npm_config_registry": "https://registry.npmjs.org",
        "npm_config_globalconfig": str(node.parent.parent / "etc/npmrc"),
        "npm_config_cache": str(Path(account.pw_dir) / ".cache/base12-npm"),
        "npm_config_update_notifier": "false",
    }
    commands = []
    if args.install:
        commands.append('"$1" "$2" ci --include=dev --no-audit --no-fund')
    commands.append('exec "$1" "$2" run build -- --webpack')
    os.setgroups([])
    os.setgid(account.pw_gid)
    os.setuid(account.pw_uid)
    os.umask(0o077)
    os.chdir(repository)
    os.execve("/bin/sh", ["/bin/sh", "-eu", "-c", "\n".join(commands), "base12-build", str(node), str(npm)], environment)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", default="/home/base12/base12academy-web")
    parser.add_argument("--env-file", default="/etc/base12/base12.env")
    parser.add_argument("--public-env-file", default="/etc/base12/build-public.json")
    parser.add_argument("--node-binary", default="/opt/base12/runtime/node-v24.24.0-linux-x64/bin/node")
    parser.add_argument("--user", default="base12")
    parser.add_argument("--expected-commit", required=True)
    parser.add_argument("--install", action="store_true", help="Apply the reviewed lock with npm ci before compiling")
    parser.add_argument("--check-only", action="store_true", help="Read-only preflight; does not compile or write files")
    parser.add_argument("--worker", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()
    if os.geteuid() != 0:
        fail("Run this launcher as root; it drops privileges before any npm command.")
    account = pwd.getpwnam(args.user)
    if args.worker:
        worker(args, account)
    repository, node, npm, public = preflight(args, account)
    print("Preflight passed: reviewed commit, Node 24.24.0, Next 16.5.3 and four public variables.", flush=True)
    print("Build limits: MemoryHigh=2G; MemoryMax=2355M; heap=1536 MiB; CPUQuota=150%; Nice=10.", flush=True)
    if args.check_only:
        return 0
    if Path(args.public_env_file).resolve() == Path(args.env_file).resolve():
        fail("The public-only snapshot cannot replace the private runtime file.")
    write_public_snapshot(Path(args.public_env_file), public)
    # A fixed transient unit prevents overlapping builds from exhausting the VPS.
    # Failed units remain available for diagnosis and need an explicit reset.
    unit = "base12-build"
    command = [
        "/usr/bin/systemd-run", "--unit=" + unit, "--wait", "--pipe", "--service-type=exec",
        "--property=MemoryAccounting=yes", "--property=MemoryHigh=2G",
        "--property=MemoryMax=2355M", "--property=MemorySwapMax=0",
        "--property=CPUQuota=150%", "--property=Nice=10", "--property=OOMPolicy=stop",
        "--property=KillMode=control-group", "--property=NoNewPrivileges=yes",
        "/usr/bin/python3", "-I", str(Path(__file__).resolve()), "--worker",
        "--repo", str(repository), "--public-env-file", args.public_env_file,
        "--node-binary", str(node), "--user", args.user, "--expected-commit", args.expected_commit,
    ]
    if args.install:
        command.append("--install")
    started = time.time_ns()
    result = subprocess.run(command, env=SYSTEM_ENV)
    if result.returncode:
        print("Build failed inside " + unit + ".service; no application or proxy was activated.", file=sys.stderr)
        return result.returncode
    build_id = repository / ".next/BUILD_ID"
    server = repository / ".next/standalone/server.js"
    if not build_id.is_file() or build_id.stat().st_mtime_ns < started or not server.is_file():
        fail("The completed build does not contain a fresh BUILD_ID and standalone server.")
    print("Build completed with a fresh BUILD_ID and standalone server. No service was activated.")
    print("Public-only packaging snapshot: " + args.public_env_file)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, KeyError, subprocess.SubprocessError):
        print("ERROR: A build prerequisite or safe configuration check failed. No variable values displayed.", file=sys.stderr)
        sys.exit(1)
