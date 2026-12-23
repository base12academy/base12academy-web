#!/usr/bin/env python3
"""Local-only release helpers. No network calls and no environment values logged."""
import argparse
import hashlib
import json
import os
import posixpath
import re
import shutil
import stat
import sys
import tarfile
from pathlib import Path, PurePosixPath

NAME_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
HEX_RE = re.compile(r"^[a-f0-9]{64}$")
RELEASE_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$")


def fail(message):
    raise ValueError(message)


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def read_names(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(data, list) or not all(isinstance(n, str) and NAME_RE.fullmatch(n) for n in data):
        fail("The variable inventory must be a JSON array of variable names.")
    if len(set(data)) != len(data):
        fail("The variable inventory contains duplicate names.")
    return data


def read_public_values(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        fail("The public configuration must be a JSON object.")
    for name, value in data.items():
        if not isinstance(name, str) or not NAME_RE.fullmatch(name) or not name.startswith("NEXT_PUBLIC_"):
            fail("Only NEXT_PUBLIC_* names are accepted in the build configuration.")
        if not isinstance(value, str) or any(ord(c) < 32 for c in value):
            fail("A public configuration value is not a single-line string: " + name)
        if re.search(r"SERVICE_ROLE|SECRET|PRIVATE|PASSWORD|REFRESH", name, re.I):
            fail("A secret-looking name cannot be a public build variable: " + name)
        if value.startswith("sb_secret_") or "PRIVATE KEY-----" in value:
            fail("A secret-looking value cannot be a public build variable: " + name)
    return data


def validate_manifest(manifest):
    if manifest.get("schema_version") != 1 or manifest.get("application") != "base12academy-web":
        fail("Unsupported release manifest.")
    if not RELEASE_RE.fullmatch(manifest.get("release_id", "")):
        fail("Invalid release identifier.")
    if not re.fullmatch(r"[a-f0-9]{40}", manifest.get("source", {}).get("commit", "")):
        fail("Invalid source commit in manifest.")
    if not re.fullmatch(r"[a-f0-9]{40}", manifest.get("source", {}).get("public_tree", "")):
        fail("Invalid public tree in manifest.")
    if manifest.get("runtime", {}).get("node_version") != "24.24.0":
        fail("This installer expects the dedicated Node 24.24.0 runtime.")
    if manifest.get("build", {}).get("next_version") != "16.5.3":
        fail("This migration package expects Next.js 16.5.3.")
    if manifest.get("runtime", {}).get("platform") != "linux":
        fail("The runtime must be Linux.")
    if manifest.get("runtime", {}).get("architecture") not in ("x64", "arm64"):
        fail("Unsupported runtime architecture.")
    public = manifest.get("public_environment")
    if not isinstance(public, dict) or not public:
        fail("Public build configuration is missing from manifest.")
    for name, digest in public.items():
        if not NAME_RE.fullmatch(name) or not name.startswith("NEXT_PUBLIC_") or not HEX_RE.fullmatch(digest):
            fail("Invalid public configuration fingerprint.")
    required = manifest.get("required_environment_names")
    if not isinstance(required, list) or not all(isinstance(n, str) and NAME_RE.fullmatch(n) for n in required):
        fail("Invalid required environment inventory.")
    if not isinstance(manifest.get("files"), dict) or not manifest["files"]:
        fail("Release file inventory is missing.")
    return manifest


def load_manifest(path):
    return validate_manifest(json.loads(Path(path).read_text(encoding="utf-8")))


def checked_members(archive, expected_root):
    members = archive.getmembers()
    names = set()
    size = 0
    links = set()
    for member in members:
        name = member.name.rstrip("/")
        parts = PurePosixPath(name).parts
        if not parts or parts[0] != expected_root or name.startswith("/") or ".." in parts:
            fail("Unsafe archive path.")
        if any(ord(c) < 32 for c in name) or "\\" in name:
            fail("Unsupported archive path.")
        if name in names:
            fail("Duplicate archive entry.")
        names.add(name)
        if not (member.isdir() or member.isfile() or member.issym()):
            fail("Archive contains an unsupported file type.")
        if member.isfile():
            if member.size < 0:
                fail("Invalid archived file size.")
            size += member.size
        if member.issym():
            if member.linkname.startswith("/") or "\\" in member.linkname:
                fail("Archive contains an absolute or unsupported symbolic link.")
            target = posixpath.normpath(posixpath.join(posixpath.dirname(name), member.linkname))
            if target != expected_root and not target.startswith(expected_root + "/"):
                fail("A symbolic link leaves the archive root.")
            links.add(name)
    for name in names:
        for parent in PurePosixPath(name).parents:
            if str(parent) in links:
                fail("An archive entry uses a symbolic link as its parent.")
    return members, size


def archive_manifest(path, expected_sha=None):
    if expected_sha and (not HEX_RE.fullmatch(expected_sha) or sha256_file(path) != expected_sha):
        fail("Release archive checksum mismatch.")
    with tarfile.open(path, "r:*") as archive:
        members, size = checked_members(archive, "base12-release")
        entry = archive.getmember("base12-release/release.json")
        if not entry.isfile() or entry.size > 8 * 1024 * 1024:
            fail("Invalid release manifest entry.")
        manifest = validate_manifest(json.load(archive.extractfile(entry)))
        archived = {m.name[len("base12-release/"):] for m in members if not m.isdir() and m.name != "base12-release/release.json"}
        if archived != set(manifest["files"]):
            fail("The archive and manifest file inventories differ.")
        return manifest, size


def safe_extract(path, destination, expected_root):
    destination = Path(destination)
    if destination.exists() and any(destination.iterdir()):
        fail("Extraction destination must be empty.")
    destination.mkdir(parents=True, exist_ok=True, mode=0o700)
    with tarfile.open(path, "r:*") as archive:
        members, total = checked_members(archive, expected_root)
        if shutil.disk_usage(destination).free < total + 128 * 1024 * 1024:
            fail("Not enough disk space for safe extraction.")
        for member in members:
            if member.isdir():
                target = destination / member.name
                target.mkdir(parents=True, exist_ok=True, mode=0o755)
                target.chmod(0o755)
        for member in members:
            if member.isfile():
                target = destination / member.name
                target.parent.mkdir(parents=True, exist_ok=True, mode=0o755)
                flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_NOFOLLOW", 0)
                mode = 0o755 if member.mode & 0o111 else 0o644
                fd = os.open(target, flags, mode)
                os.fchmod(fd, mode)
                with os.fdopen(fd, "wb") as output, archive.extractfile(member) as source:
                    shutil.copyfileobj(source, output, length=1024 * 1024)
        for member in members:
            if member.issym():
                target = destination / member.name
                target.parent.mkdir(parents=True, exist_ok=True, mode=0o755)
                target.symlink_to(member.linkname)
        root = (destination / expected_root).resolve()
        for member in members:
            if member.issym():
                target = destination / member.name
                if not target.resolve(strict=True).is_relative_to(root):
                    fail("A symbolic link does not resolve inside the extracted tree.")
    return destination / expected_root


def verify_release(root):
    root = Path(root)
    manifest = load_manifest(root / "release.json")
    for name, info in manifest["files"].items():
        parts = PurePosixPath(name).parts
        if not parts or name.startswith("/") or ".." in parts:
            fail("Invalid file path in release manifest.")
        path = root / name
        if info.get("type") == "symlink":
            if not path.is_symlink() or os.readlink(path) != info.get("target"):
                fail("Release symbolic link verification failed: " + name)
        elif info.get("type") == "file":
            if path.is_symlink() or not path.is_file() or sha256_file(path) != info.get("sha256"):
                fail("Release file verification failed: " + name)
        else:
            fail("Unknown manifest entry type.")
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    inspect = sub.add_parser("inspect")
    inspect.add_argument("--archive", required=True)
    inspect.add_argument("--sha256", required=True)
    extract = sub.add_parser("extract")
    extract.add_argument("--archive", required=True)
    extract.add_argument("--destination", required=True)
    extract.add_argument("--root", required=True)
    extract.add_argument("--sha256")
    verify = sub.add_parser("verify")
    verify.add_argument("--directory", required=True)
    args = parser.parse_args()
    if args.action == "inspect":
        manifest, total = archive_manifest(args.archive, args.sha256)
        print("\n".join([manifest["release_id"], manifest["source"]["commit"], manifest["source"]["public_tree"], manifest["runtime"]["node_version"], manifest["runtime"]["architecture"], str(total), manifest["build"].get("glibc", "")]))
    elif args.action == "extract":
        if args.sha256 and (not HEX_RE.fullmatch(args.sha256) or sha256_file(args.archive) != args.sha256):
            fail("Archive checksum mismatch.")
        safe_extract(args.archive, args.destination, args.root)
        print("Archive extracted safely.")
    else:
        verify_release(args.directory)
        print("Release file checksums verified.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, KeyError, tarfile.TarError, json.JSONDecodeError) as error:
        print("ERROR: " + str(error), file=sys.stderr)
        sys.exit(1)
