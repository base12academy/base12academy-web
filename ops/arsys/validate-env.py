#!/usr/bin/env python3
"""Validate environment metadata without printing any variable values."""
import argparse
import hashlib
import json
import os
import re
import stat
import sys
from pathlib import Path
from urllib.parse import urlsplit

from release_support import NAME_RE, fail, load_manifest


def parse_environment_file(path, require_private=True):
    path = Path(path)
    if path.is_symlink() or not path.is_file():
        fail("The environment file must be a regular file, not a symbolic link.")
    flags = os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0)
    fd = os.open(path, flags)
    with os.fdopen(fd, "r", encoding="utf-8") as stream:
        info = os.fstat(stream.fileno())
        if require_private and stat.S_IMODE(info.st_mode) != 0o600:
            fail("The private environment file must have mode 0600.")
        if require_private and os.geteuid() == 0 and info.st_uid != 0:
            fail("The production environment file must be owned by root.")
        lines = stream.read().splitlines()
    result = {}
    for number, line in enumerate(lines, 1):
        if not line.strip() or line.lstrip().startswith(("#", ";")):
            continue
        if "=" not in line:
            fail("Invalid assignment syntax at environment line " + str(number))
        name, raw = line.split("=", 1)
        name = name.strip()
        if not NAME_RE.fullmatch(name) or name in result:
            fail("Invalid or duplicated variable name at environment line " + str(number))
        raw = raw.strip()
        if raw.startswith("'"):
            if len(raw) < 2 or not raw.endswith("'") or "'" in raw[1:-1]:
                fail("Unsupported quoting for variable " + name)
            value = raw[1:-1]
        elif raw.startswith('"'):
            if len(raw) < 2 or not raw.endswith('"'):
                fail("Unsupported quoting for variable " + name)
            value = ""
            inside = raw[1:-1]
            i = 0
            while i < len(inside):
                char = inside[i]
                if char == '"':
                    fail("Unescaped quote for variable " + name)
                if char == "\\":
                    if i + 1 >= len(inside):
                        fail("Incomplete escape for variable " + name)
                    following = inside[i + 1]
                    value += following if following in '\\"$`' else "\\" + following
                    i += 2
                else:
                    value += char
                    i += 1
        else:
            if any(char in raw for char in "\\\"'"):
                fail("Use the capture tool to quote variable " + name + " safely.")
            value = raw
        if any(ord(char) < 32 or ord(char) == 127 for char in value):
            fail("Control characters are not allowed in variable " + name)
        result[name] = value
    return result


def validate_values(values, manifest, process_mode=False):
    errors = []
    for name in manifest["required_environment_names"]:
        if not values.get(name, "").strip():
            errors.append("Missing required variable: " + name)
    for name, fingerprint in manifest["public_environment"].items():
        actual = hashlib.sha256(values.get(name, "").encode("utf-8")).hexdigest()
        if actual != fingerprint:
            errors.append("Public value differs from the completed build: " + name)
    for name in values:
        if name in ("NODE_EXTRA_CA_CERTS", "NODE_TLS_REJECT_UNAUTHORIZED", "LD_PRELOAD", "LD_LIBRARY_PATH") and values[name]:
            errors.append("Unexpected runtime override: " + name)
    expected_runtime = {"NODE_ENV": "production", "HOSTNAME": "127.0.0.1", "PORT": "3000", "NODE_OPTIONS": "--max-old-space-size=1536"}
    for name, expected in expected_runtime.items():
        if (process_mode or name in values) and values.get(name) != expected:
            errors.append("Unexpected runtime setting: " + name)
    if values.get("BASE12_DEPLOYMENT_ENV", "").lower() == "staging":
        errors.append("This is a production migration package, not a staging environment.")
    try:
        site = urlsplit(values.get("NEXT_PUBLIC_SITE_URL", ""))
        if site.scheme != "https" or site.hostname not in ("base12academy.es", "www.base12academy.es") or site.username or site.password or site.query or site.fragment or site.path not in ("", "/"):
            errors.append("Invalid public production origin: NEXT_PUBLIC_SITE_URL")
        supabase = urlsplit(values.get("NEXT_PUBLIC_SUPABASE_URL", ""))
        if supabase.scheme != "https" or not supabase.hostname or supabase.username or supabase.password or supabase.query or supabase.fragment:
            errors.append("Invalid Supabase endpoint: NEXT_PUBLIC_SUPABASE_URL")
    except ValueError:
        errors.append("A configured public URL is malformed.")
    if values.get("SUPABASE_SERVICE_ROLE_KEY") == values.get("NEXT_PUBLIC_SUPABASE_ANON_KEY"):
        errors.append("The Supabase server key must differ from the public key.")
    redsys_names = {"REDSYS_ENV", "REDSYS_MERCHANT_CODE", "REDSYS_TERMINAL", "REDSYS_SECRET_KEY", "REDSYS_SIGNING_KEY", "REDSYS_API_KEY"}
    if manifest.get("redsys_required", False) or redsys_names.intersection(manifest["required_environment_names"]) or any(values.get(n) for n in redsys_names):
        individual = all(values.get(n, "").strip() for n in ("REDSYS_MERCHANT_CODE", "REDSYS_TERMINAL")) and bool(values.get("REDSYS_SECRET_KEY", "").strip() or values.get("REDSYS_SIGNING_KEY", "").strip())
        packed = bool(values.get("REDSYS_API_KEY", "").strip())
        if not individual and not packed:
            errors.append("The configured Redsys credential set is incomplete.")
        if individual and values.get("REDSYS_ENV", "").strip().upper() not in ("PROD", "PRODUCTION", "LIVE", "TEST", "SANDBOX"):
            errors.append("REDSYS_ENV must explicitly preserve the existing configured mode.")
    return sorted(set(errors))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", required=True)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--env-file")
    group.add_argument("--process-env", action="store_true")
    args = parser.parse_args()
    manifest = load_manifest(args.manifest)
    values = dict(os.environ) if args.process_env else parse_environment_file(args.env_file)
    errors = validate_values(values, manifest, args.process_env)
    if errors:
        for error in errors:
            print("ERROR: " + error, file=sys.stderr)
        return 1
    print("Environment structure and public build fingerprints verified; no credential values displayed.")
    print("This check does not authenticate external services or verify payment or student access.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (ValueError, OSError, UnicodeError, KeyError, json.JSONDecodeError):
        print("ERROR: Could not safely read the environment or release manifest. No values were displayed.", file=sys.stderr)
        sys.exit(1)
