"""Generate a unique painted icon for every 2D effect that has no skill icon yet.

Usage: python tools/gen_effect_icons.py [max_workers]

Uses Meta Muse Image through OpenRouter (/api/v1/images, ~$0.01 per icon).
Saves 512x512 PNGs in assets/icons/effects/<effect-id>.png.
"""
import base64
import io
import json
import os
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "icons" / "effects"
OUT.mkdir(parents=True, exist_ok=True)
MODEL = "meta/muse-image"
URL = "https://openrouter.ai/api/v1/images"

STYLE = (
    "Painted RPG skill icon, stylized hand-painted game art, bold brush strokes, "
    "simple readable silhouette, centered subject filling most of the frame, low detail. "
    "No text, no letters, no logo, no border, no frame, no UI, no grid lines."
)


def api_key():
    key = os.environ.get("OPENROUTER_API_KEY")
    if key:
        return key.strip()
    env = Path(os.environ.get("LOCALAPPDATA", "")) / "hermes" / ".env"
    for line in env.read_text(encoding="utf-8", errors="ignore").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("OPENROUTER_API_KEY not found")


def prompt_for(e):
    c = e.get("colors") or {}
    primary = c.get("primary", "#ffb35c")
    secondary = c.get("secondary", "#ffe9c4")
    tags = ", ".join(e.get("tags") or [])
    desc = (e.get("description") or "").strip().rstrip(".")
    return (
        "Painted RPG skill icon representing the spell \"" + e["name"] + "\" (" + tags + "). "
        + desc + ". "
        "Soft radial gradient background: a glow close to " + primary + " near the centre, "
        "fading to a deep, near-black shade of " + secondary + " at the edges. " + STYLE
    )


def generate(e, key):
    payload = {"model": MODEL, "prompt": prompt_for(e), "size": "1024x1024", "n": 1}
    req = urllib.request.Request(
        URL,
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://theassetbook.vercel.app",
            "X-Title": "the Asset Book effect icons",
        },
    )
    with urllib.request.urlopen(req, timeout=240) as r:
        data = json.loads(r.read().decode())
    if "error" in data:
        raise RuntimeError(json.dumps(data["error"]))
    raw = base64.b64decode(data["data"][0]["b64_json"])
    img = Image.open(io.BytesIO(raw)).convert("RGB").resize((512, 512), Image.LANCZOS)
    img.save(OUT / (e["id"] + ".png"), optimize=True)
    return float((data.get("usage") or {}).get("cost") or 0)


def main():
    key = api_key()
    manifest = json.loads(re.search(
        r"window\.EFFECT_MANIFEST\s*=\s*(\{.*\});",
        (ROOT / "web" / "data" / "manifest.js").read_text(encoding="utf-8"),
        re.S,
    ).group(1))
    skills = {i["id"] for i in json.loads(
        (ROOT / "assets" / "icons" / "icons.json").read_text(encoding="utf-8"))["icons"]}

    targets = [e for e in manifest["effects"] if e["id"] not in skills]
    if len(sys.argv) > 1:
        targets = targets[:int(sys.argv[1])]

    workers = 4
    print("generating", len(targets), "icons with", workers, "workers", flush=True)
    total = 0.0
    errors = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        jobs = {pool.submit(generate, e, key): e for e in targets}
        for fut in as_completed(jobs):
            e = jobs[fut]
            try:
                cost = fut.result()
                total += cost
                print("  ok %-22s $%.4f" % (e["id"], cost), flush=True)
            except Exception as exc:
                errors.append(e["id"])
                print("  FAIL", e["id"], str(exc)[:160], flush=True)
    print("done: %d icons, $%.2f, %d errors" % (len(targets) - len(errors), total, len(errors)))
    if errors:
        print("retry failed:", " ".join(errors))


if __name__ == "__main__":
    main()
