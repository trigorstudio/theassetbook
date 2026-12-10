"""Generate basic RPG item icons with Muse Image through ImageRouter.

Usage: IMAGEROUTER_API_KEY=... python tools/gen_item_icons.py [icon-id ...] [--force]

Each icon gets its own soft radial gradient background. Output: 512x512 PNG in
assets/icons/, metadata merged into assets/icons/icons.json without removing
existing icons.
"""
import base64
import concurrent.futures
import io
import json
import os
import sys
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ICON_DIR = ROOT / "assets" / "icons"
ICONS_JSON = ICON_DIR / "icons.json"
MODEL = "meta/muse-image"
URL = "https://api.imagerouter.io/v1/openai/images/generations"

STYLE = (
    "Painted RPG item icon, stylized hand-painted game art, bold brush strokes, "
    "simple readable silhouette, low detail, one centered object filling most of the frame. "
    "No text, no letters, no logo, no border, no frame, no UI, no grid lines, no character."
)

ICONS = [
    {"id": "red-potion", "name": "Red Potion", "category": "item",
     "tags": ["potion", "healing", "consumable"],
     "desc": "Classic red healing potion in a corked glass bottle.",
     "subject": "a small corked glass potion bottle filled with glowing red liquid, a few red sparkles",
     "bg": ("warm crimson", "#b84242", "deep wine black", "#16070a")},
    {"id": "blue-potion", "name": "Blue Potion", "category": "item",
     "tags": ["potion", "mana", "consumable"],
     "desc": "Classic blue mana potion with a bright magical glow.",
     "subject": "a small corked glass potion bottle filled with glowing blue liquid, tiny magical bubbles",
     "bg": ("arcane blue", "#346bb8", "deep midnight", "#07101f")},
    {"id": "phoenix-feather", "name": "Phoenix Feather", "category": "item",
     "tags": ["feather", "revival", "rare"],
     "desc": "Radiant phoenix feather used for revival magic.",
     "subject": "a single radiant phoenix feather with fiery orange red and gold plumage, small embers",
     "bg": ("ember gold", "#c9822e", "charred violet black", "#170a10")},
    {"id": "antidote", "name": "Antidote", "category": "item",
     "tags": ["antidote", "poison", "consumable"],
     "desc": "Green herbal antidote for poisoned allies.",
     "subject": "a small glass vial of green herbal antidote with a leaf floating inside",
     "bg": ("herbal green", "#4f8f45", "deep swamp black", "#071208")},
    {"id": "ether", "name": "Ether", "category": "item",
     "tags": ["ether", "mana", "consumable"],
     "desc": "Turquoise ether vial restoring magical energy.",
     "subject": "a faceted glass vial filled with luminous turquoise ether, small arcane sparks",
     "bg": ("turquoise", "#2f9f9a", "deep teal black", "#061315")},
    {"id": "bomb", "name": "Bomb", "category": "item",
     "tags": ["bomb", "explosive", "throwable"],
     "desc": "Round black powder bomb with a sparking fuse.",
     "subject": "a round black iron bomb with a short sparking fuse, warm orange sparks",
     "bg": ("charcoal orange", "#8a4a2f", "near black", "#100908")},
    {"id": "torch", "name": "Torch", "category": "item",
     "tags": ["torch", "fire", "tool"],
     "desc": "Wooden torch with a bright painted flame.",
     "subject": "a wooden torch wrapped in cloth with a bright orange flame and floating embers",
     "bg": ("fire amber", "#c2702f", "dark cave brown", "#160c06")},
    {"id": "rope", "name": "Rope", "category": "item",
     "tags": ["rope", "tool", "adventure"],
     "desc": "Coiled hemp rope for dungeon exploration.",
     "subject": "a neatly coiled length of rough hemp rope with a loose end",
     "bg": ("warm ochre", "#9a713e", "dark leather brown", "#151008")},
    {"id": "iron-key", "name": "Iron Key", "category": "item",
     "tags": ["key", "dungeon", "tool"],
     "desc": "Heavy iron key for old dungeon doors.",
     "subject": "a heavy antique iron key with a round bow and simple teeth, faint metallic glint",
     "bg": ("cold steel", "#5f6f82", "deep slate black", "#080d14")},
    {"id": "lockpick", "name": "Lockpick", "category": "item",
     "tags": ["lockpick", "thief", "tool"],
     "desc": "Slim steel lockpick for chests and doors.",
     "subject": "a slim steel lockpick with a curved hook and a small wrapped handle",
     "bg": ("muted silver", "#697482", "dark charcoal", "#0b0d12")},
    {"id": "old-map", "name": "Old Map", "category": "item",
     "tags": ["map", "quest", "adventure"],
     "desc": "Weathered parchment map with no readable text.",
     "subject": "a weathered rolled parchment map with abstract route lines and a red cross mark, no readable text",
     "bg": ("parchment gold", "#b99052", "dark sepia", "#171008")},
    {"id": "bread", "name": "Bread", "category": "item",
     "tags": ["food", "bread", "restore"],
     "desc": "Crusty travel bread restoring a little energy.",
     "subject": "a crusty golden loaf of travel bread with a scored top and a few crumbs",
     "bg": ("warm wheat", "#c28a45", "dark bakery brown", "#160e06")},
    {"id": "healing-herb", "name": "Healing Herb", "category": "item",
     "tags": ["herb", "healing", "nature"],
     "desc": "Fresh green healing herb tied with twine.",
     "subject": "a small bundle of fresh green healing herbs tied with twine, soft leaf glow",
     "bg": ("leaf green", "#4c8f54", "deep forest black", "#071208")},
    {"id": "small-ruby", "name": "Small Ruby", "category": "item",
     "tags": ["gem", "ruby", "treasure"],
     "desc": "Small cut ruby used as treasure or crafting material.",
     "subject": "a small faceted ruby gemstone glowing red from within, tiny bright highlights",
     "bg": ("ruby red", "#b83755", "deep garnet black", "#150710")},
    {"id": "iron-sword", "name": "Iron Sword", "category": "item",
     "tags": ["sword", "weapon", "equipment"],
     "desc": "Simple iron sword, the classic starter weapon.",
     "subject": "a simple iron sword with a straight steel blade, brown grip and modest crossguard",
     "bg": ("steel blue", "#4f6d8c", "deep iron black", "#0a1018")},
]


def api_key():
    key = os.environ.get("IMAGEROUTER_API_KEY")
    if key:
        return key.strip()
    raise SystemExit("IMAGEROUTER_API_KEY not found")


def prompt_for(icon):
    cname, chex, ename, ehex = icon["bg"]
    return (
        "Painted RPG item icon of " + icon["subject"] + ", centered. "
        "Background is a soft radial gradient: " + cname + " " + chex + " in the centre, "
        "fading smoothly to " + ename + " " + ehex + " at the edges. "
        + STYLE
    )


def generate(icon, key):
    payload = {
        "model": MODEL,
        "prompt": prompt_for(icon),
        "size": "1600x1600",
        "response_format": "b64_ephemeral",
        "output_format": "png"
    }
    req = urllib.request.Request(
        URL,
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=300) as r:
        data = json.loads(r.read().decode())
    if "error" in data:
        raise SystemExit("ImageRouter error: " + json.dumps(data["error"]))
    item = data["data"][0]
    if item.get("b64_json"):
        raw = base64.b64decode(item["b64_json"])
    elif item.get("url"):
        with urllib.request.urlopen(item["url"], timeout=120) as r:
            raw = r.read()
    else:
        raise SystemExit("ImageRouter response without image data: " + json.dumps(data)[:800])
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    return img, data.get("usage", {})


def load_existing():
    if not ICONS_JSON.exists():
        return []
    try:
        return json.loads(ICONS_JSON.read_text(encoding="utf-8")).get("icons", [])
    except Exception:
        return []


def meta_for(icon):
    return {
        "id": icon["id"],
        "name": icon["name"],
        "category": icon["category"],
        "tags": icon["tags"],
        "description": icon["desc"],
        "file": "assets/icons/%s.png" % icon["id"]
    }


def main():
    args = [a for a in sys.argv[1:] if a != "--force"]
    force = "--force" in sys.argv
    only = set(args)
    key = api_key()
    existing = {m.get("id"): m for m in load_existing() if m.get("id")}
    total = 0.0
    cost_reported = False
    generated = 0

    selected = [icon for icon in ICONS if not only or icon["id"] in only]
    pending = []
    for icon in selected:
        out = ICON_DIR / (icon["id"] + ".png")
        if out.exists() and not force:
            print("keeping", icon["id"], "(already generated)")
        else:
            pending.append((icon, out))
        existing[icon["id"]] = meta_for(icon)

    def make_one(pair):
        icon, _out = pair
        return icon, generate(icon, key)

    if pending:
        print("generating", len(pending), "icons with Muse Image...", flush=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            for icon, result in pool.map(make_one, pending):
                img, usage = result
                raw_cost = usage.get("cost", usage.get("total_cost"))
                cost_text = ""
                if raw_cost is not None:
                    cost = float(raw_cost)
                    total += cost
                    cost_reported = True
                    cost_text = "  $%.4f" % cost
                img = img.resize((512, 512), Image.LANCZOS)
                img.save(ICON_DIR / (icon["id"] + ".png"), optimize=True)
                generated += 1
                print("  saved %s.png  (%dx%d)%s" % (icon["id"], img.width, img.height, cost_text), flush=True)

    # Keep the original skill ordering first, then append item icons in the curated order.
    original_order = [m.get("id") for m in load_existing() if m.get("id") in existing]
    item_order = [icon["id"] for icon in ICONS if icon["id"] in existing]
    rest = [existing[i] for i in original_order if i not in item_order]
    ordered = rest + [existing[i] for i in item_order]

    ICONS_JSON.write_text(json.dumps({"icons": ordered}, indent=2), encoding="utf-8")
    total_text = "  total $%.2f" % total if cost_reported else ""
    print("wrote", ICONS_JSON, "(%d icons)  generated %d%s" % (len(ordered), generated, total_text))


if __name__ == "__main__":
    main()
