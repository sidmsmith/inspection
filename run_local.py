"""The inspection app on this computer, in one command: python run_local.py [port]  ->  http://localhost:3000

Serves the pages and the API together (instead of server.js + api/index.py) and signs in with the Work folder's token
helper (.claude/mawm/mawm_token.py), which refreshes an expired token by itself. Nothing is written to .token.
Local only: Vercel does not use this file.
"""
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HELPER = ROOT.parent / ".claude" / "mawm" / "mawm_token.py"
PAGES = {"", "index.html", "admin.html"}
FOLDERS = ("css/", "js/", "config/", "samples/")
IMAGES = (".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".ico")

# api/index.py stops at import without these; sign_in below replaces their use
os.environ.setdefault("MANHATTAN_PASSWORD", "not-used")
os.environ.setdefault("MANHATTAN_SECRET", "not-used")
sys.path.insert(0, str(ROOT / "api"))
import index  # noqa: E402
from flask import request, send_from_directory  # noqa: E402


def sign_in(org):
    org = (org or "").strip().upper()
    if not re.fullmatch(r"[A-Z0-9-]{2,30}", org):
        return None, None
    r = subprocess.run([sys.executable, str(HELPER), "--org", org, "--path"], capture_output=True, text=True, timeout=60)
    path = Path((r.stdout.strip().splitlines() or [""])[-1])
    if r.returncode or not path.is_file():
        print(f"[run_local] no token for {org}")
        return None, None
    return index.normalize_token(path.read_text(encoding="utf-8")), "token-helper"


index.resolve_bearer_token = sign_in


@index.app.before_request
def pages():
    path = request.path.lstrip("/")
    if request.method != "GET":
        return None
    if path in PAGES:
        return send_from_directory(ROOT, path or "index.html")
    if path.startswith(FOLDERS) and (ROOT / path).is_file():
        return send_from_directory(ROOT, path)
    if path.lower().endswith(IMAGES):
        return send_from_directory(ROOT / "public" if (ROOT / "public" / path).is_file() else ROOT, path)
    return None


@index.app.after_request
def fresh(response):
    response.headers["Cache-Control"] = "no-cache"
    return response


if __name__ == "__main__":
    index.app.run(host="127.0.0.1", port=int(sys.argv[1]) if len(sys.argv) > 1 else 3000, debug=False)
