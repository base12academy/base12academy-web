#!/usr/bin/env python3
"""Package an existing Linux standalone build. Does not install or compile anything."""
import argparse
import datetime
import hashlib
import io
import json
import os
import platform
import pwd
import re
import subprocess
import sys
import tarfile
from pathlib import Path

from release_support import fail, read_names, read_public_values, sha256_file, validate_manifest

REQUIRED_PUBLIC = {"NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"}
SENSITIVE_NAMES = {".git", ".ssh", ".npmrc", ".netrc", "credentials.json", "service-account.json"}


def run(command, cwd=None):
    return subprocess.check_output(command, cwd=cwd, text=True, stderr=subprocess.DEVNULL).strip()


def excluded(relative):
    parts = relative.parts
    if parts and parts[0] == "public":
        return True
    if len(parts) >= 2 and parts[:2] in ((".next", "static"), (".next", "cache")):
        return True
    for part in parts:
        lower = part.lower()
        if part in SENSITIVE_NAMES or lower.startswith(".env"):
            return True
        if lower.endswith((".pem", ".key", ".p12", ".pfx")) or lower.startswith(("id_rsa", "id_ed25519")):
            return True
    return False


def collect(source, destination_prefix="", static=False):
    source = source.resolve()
    items = []
    skipped = []
    for directory, dirs, files in os.walk(source, followlinks=False):
        for name in sorted(dirs + files):
            path = Path(directory) / name
            relative = path.relative_to(source)
            if excluded(relative):
                skipped.append(str(relative))
                if name in dirs:
                    dirs.remove(name)
                continue
            if path.is_dir() and not path.is_symlink():
                continue
            archive_name = str(Path(destination_prefix) / relative).replace(os.sep, "/")
            if path.is_symlink():
                target = os.readlink(path)
                if os.path.isabs(target) or not path.resolve(strict=True).is_relative_to(source):
                    fail("Standalone contains a symbolic link outside its tree: " + archive_name)
                if excluded(path.resolve(strict=True).relative_to(source)) and not static:
                    fail("Standalone link targets an excluded path: " + archive_name)
                info = {"type": "symlink", "target": target}
            elif path.is_file():
                info = {"type": "file", "sha256": sha256_file(path), "size": path.stat().st_size}
            else:
                fail("Standalone contains an unsupported file type: " + archive_name)
            items.append((archive_name, path, info))
    return items, skipped


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", required=True)
    parser.add_argument("--node-binary", required=True, help="The exact Node 24.24.0 binary used for the build")
    parser.add_argument("--public-env-file", required=True, help="JSON object of the actual public build values; no server secrets")
    parser.add_argument("--required-env-names", required=True, help="JSON array: actual names required from the existing production environment")
    parser.add_argument("--output", required=True)
    parser.add_argument("--release-id")
    args = parser.parse_args()
    repo = Path(args.repo).resolve()
    output = Path(args.output).resolve()
    if output.exists() or output.with_suffix(output.suffix + ".sha256").exists():
        fail("Output already exists; choose a fresh release filename.")
    if platform.system() != "Linux":
        fail("Packaging must run in a compatible Linux build environment.")
    node = json.loads(run([args.node_binary, "-p", "JSON.stringify({version:process.versions.node,platform:process.platform,arch:process.arch})"]))
    if node != {"version": "24.24.0", "platform": "linux", "arch": node.get("arch")} or node["arch"] not in ("x64", "arm64"):
        fail("Use the Linux Node 24.24.0 build runtime.")
    git = ["git"]
    if os.geteuid() == 0 and repo.stat().st_uid != 0:
        git = ["runuser", "-u", pwd.getpwuid(repo.stat().st_uid).pw_name, "--", "git"]
    sha = run(git + ["rev-parse", "HEAD"], repo)
    if subprocess.run(git + ["diff", "--quiet", sha, "--", "public"], cwd=repo).returncode != 0:
        fail("Tracked public assets differ from the source commit.")
    if run(git + ["ls-files", "--others", "--exclude-standard", "--", "public"], repo):
        fail("Untracked public assets would not be available in the VPS source commit.")
    public_tree = run(git + ["rev-parse", sha + ":public"], repo)
    standalone = repo / ".next" / "standalone"
    static = repo / ".next" / "static"
    for path in [standalone / "server.js", standalone / ".next" / "BUILD_ID", repo / ".next" / "BUILD_ID", standalone / "node_modules" / "next" / "package.json"]:
        if not path.is_file():
            fail("A required completed standalone build file is missing: " + path.name)
    if not static.is_dir() or not any(static.rglob("*.js")):
        fail("The completed .next/static tree is missing.")
    build_id = (repo / ".next" / "BUILD_ID").read_text().strip()
    if not build_id or build_id != (standalone / ".next" / "BUILD_ID").read_text().strip():
        fail("The standalone build ID does not match the completed build.")
    next_version = json.loads((standalone / "node_modules" / "next" / "package.json").read_text())["version"]
    if next_version != "16.5.3":
        fail("Only the reviewed Next.js 16.5.3 build is accepted.")
    public = read_public_values(args.public_env_file)
    if not REQUIRED_PUBLIC.issubset(public) or any(not public[n] for n in REQUIRED_PUBLIC):
        fail("The exact public site and Supabase build settings are required.")
    required = sorted(set(read_names(args.required_env_names)) | REQUIRED_PUBLIC | {"SUPABASE_SERVICE_ROLE_KEY"})
    items, skipped = collect(standalone)
    static_items, static_skipped = collect(static, ".next/static", static=True)
    items += static_items
    names = [entry[0] for entry in items]
    if len(names) != len(set(names)) or "release.json" in names:
        fail("Duplicate release output paths.")
    now = datetime.datetime.now(datetime.timezone.utc)
    release_id = args.release_id or now.strftime("%Y%m%dT%H%M%SZ-") + sha[:12]
    libc_name, libc_version = platform.libc_ver()
    if libc_name != "glibc" or not libc_version:
        fail("The Linux build must use glibc compatible with Ubuntu 24.04.")
    manifest = {
        "schema_version": 1,
        "application": "base12academy-web",
        "release_id": release_id,
        "created_at": now.isoformat(),
        "source": {"repository": "base12academy/base12academy-web", "commit": sha, "public_tree": public_tree,
                   "modified_tracked_paths": run(git + ["diff", "--name-only", "HEAD"], repo).splitlines()},
        "build": {"build_id": build_id, "next_version": next_version, "node_version": node["version"], "glibc": libc_version},
        "runtime": {"node_version": "24.24.0", "platform": "linux", "architecture": node["arch"]},
        "public_environment": {name: hashlib.sha256(value.encode("utf-8")).hexdigest() for name, value in sorted(public.items())},
        "required_environment_names": required,
        "redsys_required": True,
        "public_assets": "Copy the exact source commit public tree from the existing VPS repository.",
        "excluded_paths": sorted(skipped + [".next/static/" + p for p in static_skipped]),
        "files": {name: info for name, _, info in sorted(items)},
    }
    validate_manifest(manifest)
    encoded_manifest = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_name(output.name + ".partial")
    if temporary.exists():
        fail("An unfinished package with this name exists; inspect it first.")
    try:
        with tarfile.open(temporary, "w:gz", compresslevel=6) as archive:
            directory = tarfile.TarInfo("base12-release")
            directory.type = tarfile.DIRTYPE
            directory.mode = 0o755
            archive.addfile(directory)
            for name, path, info in sorted(items):
                entry = tarfile.TarInfo("base12-release/" + name)
                entry.uid = entry.gid = 0
                entry.uname = entry.gname = "root"
                if info["type"] == "symlink":
                    entry.type = tarfile.SYMTYPE
                    entry.linkname = info["target"]
                    entry.mode = 0o777
                    archive.addfile(entry)
                else:
                    entry.size = info["size"]
                    entry.mode = 0o755 if path.stat().st_mode & 0o111 else 0o644
                    with open(path, "rb") as stream:
                        archive.addfile(entry, stream)
            entry = tarfile.TarInfo("base12-release/release.json")
            entry.size = len(encoded_manifest)
            entry.mode = 0o644
            archive.addfile(entry, io.BytesIO(encoded_manifest))
        os.replace(temporary, output)
    finally:
        if temporary.exists():
            temporary.unlink()
    digest = sha256_file(output)
    output.with_suffix(output.suffix + ".sha256").write_text(digest + "  " + output.name + "\n", encoding="ascii")
    print("Release packaged: " + output.name)
    print("Release ID: " + release_id)
    print("Files: " + str(len(items)) + "; public assets and server secrets excluded.")
    print("SHA-256: " + digest)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, subprocess.SubprocessError, json.JSONDecodeError) as error:
        print("ERROR: " + str(error), file=sys.stderr)
        sys.exit(1)
