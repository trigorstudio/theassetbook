"""Generate the skill icon set through OpenRouter's image models.

Usage:
  python tools/gen_icons.py            # all sheets
  python tools/gen_icons.py 0          # only the first sheet

Reads OPENROUTER_API_KEY from the environment, or from the Hermes .env file.
Saves 2x2 contact sheets in assets/icons/sheets/ and cropped 256px icons in
assets/icons/, plus assets/icons/icons.json.
"""
import base64
import io
import json
import os
import sys
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ICON_DIR = ROOT / "assets" / "icons"
SHEET_DIR = ICON_DIR / "sheets"
SHEET_DIR.mkdir(parents=True, exist_ok=True)

MODEL = "google/gemini-2.5-flash-image"
URL = "https://openrouter.ai/api/v1/chat/completions"

STYLE = (
    "Painted RPG skill icon, stylized hand-painted game art, bold brush strokes, "
    "simple readable silhouette, low detail, dramatic rim light, dark neutral background, "
    "centered symbol, no text, no letters, no border, no watermark, no UI frame."
)

SHEETS = [
    {
        "id": "blade-storm",
        "prompt": (
            "A 2x2 grid of four separate square game skill icons on a dark slate background. "
            "There must be NO visible grid lines, NO dividers, NO borders, NO text — each icon "
            "floats in its own quadrant with clear margins. Quadrants: top-left a silver sword "
            "slash arc; top-right a flaming sword wreathed in fire; bottom-left a swirling grey "
            "tornado; bottom-right a glowing orange fireball. Consistent painterly style, same "
            "lighting and scale in all four. " + STYLE
        ),
        "icons": [
            {"id": "sword-slash", "name": "Sword Slash", "category": "attack",
             "tags": ["sword", "slash", "physical"],
             "desc": "Basic blade slash — clean steel arc with a white edge highlight."},
            {"id": "flame-sword", "name": "Flame Sword", "category": "attack",
             "tags": ["sword", "fire", "enchanted"],
             "desc": "Enchanted blade wrapped in orange fire, for fire-melee skills."},
            {"id": "tornado", "name": "Tornado", "category": "elemental",
             "tags": ["wind", "storm", "aoe"],
             "desc": "Spinning wind funnel — wind AoE or movement skill."},
            {"id": "fireball", "name": "Fireball", "category": "elemental",
             "tags": ["fire", "projectile", "spell"],
             "desc": "Classic molten projectile with a hot core and smoke trail."},
        ],
    },
    {
        "id": "light-guard",
        "prompt": (
            "A 2x2 grid of four separate square game skill icons on a dark slate background. "
            "NO visible grid lines, NO dividers, NO borders, NO text. Quadrants: top-left a green "
            "healing cross made of leaves and soft light; top-right a sturdy blue-white shield; "
            "bottom-left a golden holy lightburst; bottom-right a jagged ice shard crystal. "
            "Consistent painterly style, same lighting and scale. " + STYLE
        ),
        "icons": [
            {"id": "heal", "name": "Heal", "category": "support",
             "tags": ["heal", "nature", "restore"],
             "desc": "Soft green healing light with a leaf cross."},
            {"id": "shield", "name": "Shield", "category": "support",
             "tags": ["shield", "defence", "guard"],
             "desc": "Reinforced shield icon for block and barrier skills."},
            {"id": "holy-light", "name": "Holy Light", "category": "holy",
             "tags": ["holy", "light", "divine"],
             "desc": "Golden burst of divine light for smite and blessing skills."},
            {"id": "ice-shard", "name": "Ice Shard", "category": "elemental",
             "tags": ["ice", "frost", "projectile"],
             "desc": "Sharp frozen crystal for frost bolts and ice spikes."},
        ],
    },
    {
        "id": "shadow-earth",
        "prompt": (
            "A 2x2 grid of four separate square game skill icons on a dark slate background. "
            "NO visible grid lines, NO dividers, NO borders, NO text. Quadrants: top-left a "
            "poison bubble with dripping green venom; top-right a purple shadow bolt orb; "
            "bottom-left a stone earth spike breaking out of the ground; bottom-right a swift "
            "lightning bolt. Consistent painterly style, same lighting and scale. " + STYLE
        ),
        "icons": [
            {"id": "poison", "name": "Poison", "category": "nature",
             "tags": ["poison", "venom", "dot"],
             "desc": "Bubbling green venom for poison stacks and damage over time."},
            {"id": "shadow-bolt", "name": "Shadow Bolt", "category": "dark",
             "tags": ["shadow", "dark", "projectile"],
             "desc": "Purple-black orb of shadow magic."},
            {"id": "earth-spike", "name": "Earth Spike", "category": "nature",
             "tags": ["earth", "stone", "spike"],
             "desc": "Rock spike erupting from the ground."},
            {"id": "lightning", "name": "Lightning", "category": "elemental",
             "tags": ["lightning", "storm", "spell"],
             "desc": "Fast electric bolt for chain and strike skills."},
        ],
    },
]


def api_key():
    key = os.environ.get("OPENROUTER_API_KEY")
    if key:
        return key.strip()
    env = Path(os.environ.get("LOCALAPPDATA", "")) / "hermes" / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8", errors="ignore").splitlines():
            if line.startswith("OPENROUTER_API_KEY="):
                return line.split("=", 1)[1].strip()
    raise SystemExit("OPENROUTER_API_KEY not found (env or Hermes .env)")


def generate(prompt, key):
    payload = {
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "modalities": ["image", "text"],
        "image_config": {"aspect_ratio": "1:1"},
    }
    req = urllib.request.Request(
        URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://theassetbook.vercel.app",
            "X-Title": "the Asset Book icons",
        },
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        data = json.loads(r.read().decode("utf-8"))

    if "error" in data:
        raise SystemExit("OpenRouter error: " + json.dumps(data["error"]))

    msg = data["choices"][0]["message"]
    imgs = msg.get("images") or []
    if not imgs:
        content = msg.get("content")
        if isinstance(content, list):
            for part in content:
                if part.get("type") in ("image_url", "output_image"):
                    imgs.append(part)
    if not imgs:
        raise SystemExit("No image in response: " + json.dumps(msg)[:500])

    first = imgs[0]
    url = None
    if isinstance(first, dict):
        url = (first.get("image_url") or {}).get("url") or first.get("url") or first.get("data")
    if not url:
        raise SystemExit("Unsupported image payload: " + json.dumps(first)[:300])
    if url.startswith("data:"):
        b64 = url.split(",", 1)[1]
    else:
        with urllib.request.urlopen(url, timeout=60) as r:
            b64 = base64.b64encode(r.read()).decode("ascii")
    return Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")


def run_sheet(sheet, key):
    print("generating", sheet["id"], "...", flush=True)
    img = generate(sheet["prompt"], key)
    img.save(SHEET_DIR / (sheet["id"] + ".png"))
    w, h = img.size
    cw, ch = w // 2, h // 2
    for i, meta in enumerate(sheet["icons"]):
        col, row = i % 2, i // 2
        crop = img.crop((col * cw, row * ch, (col + 1) * cw, (row + 1) * ch))
        crop = crop.resize((256, 256), Image.LANCZOS)
        crop.save(ICON_DIR / (meta["id"] + ".png"), optimize=True)
        print("  ->", meta["id"] + ".png", flush=True)


def main():
    key = api_key()
    only = sys.argv[1] if len(sys.argv) > 1 else None
    metas = []
    for idx, sheet in enumerate(SHEETS):
        if only is not None and str(idx) != str(only) and sheet["id"] != only:
            metas.extend(sheet["icons"])
            continue
        run_sheet(sheet, key)
        metas.extend(sheet["icons"])

    # merge with existing metadata so a partial run keeps the rest
    out = ICON_DIR / "icons.json"
    if out.exists():
        try:
            old = json.loads(out.read_text(encoding="utf-8"))
            known = {m["id"]: m for m in old.get("icons", [])}
            for m in metas:
                known[m["id"]] = m
            metas = list(known.values())
        except Exception:
            pass
    for m in metas:
        m["file"] = "assets/icons/%s.png" % m["id"]
    out.write_text(json.dumps({"icons": metas}, indent=2), encoding="utf-8")
    print("wrote", out, "(%d icons)" % len(metas))


if __name__ == "__main__":
    main()
