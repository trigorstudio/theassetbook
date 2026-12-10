"""Generate skill icons one by one with Meta Muse Image (OpenRouter /images).

Usage: python tools/gen_icons_single.py [icon-id ...]

Each icon gets its own soft radial gradient background. Output: 512x512 PNG in
assets/icons/, metadata merged into assets/icons/icons.json.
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
ICONS_JSON = ICON_DIR / "icons.json"
MODEL = "meta/muse-image"
URL = "https://openrouter.ai/api/v1/images"

STYLE = (
    "Painted RPG skill icon, stylized hand-painted game art, bold brush strokes, "
    "simple readable silhouette, low detail, centered symbol filling most of the frame. "
    "No text, no letters, no logo, no border, no frame, no UI, no grid lines."
)

ICONS = [
    {"id": "sword-slash", "name": "Sword Slash", "category": "attack",
     "tags": ["sword", "slash", "physical"],
     "desc": "Basic blade slash — clean steel arc with a white edge highlight.",
     "subject": "a silver sword slash arc with a bright white edge, a few motion sparks",
     "bg": ("steel blue", "#4a6a8a", "near-black navy", "#0c121a")},
    {"id": "sword-strike", "name": "Sword Strike", "category": "attack",
     "tags": ["sword", "strike", "physical"],
     "desc": "Longsword mid-strike with a bright edge and impact sparks.",
     "subject": "a longsword mid-strike angled forward, bright steel edge, impact sparks and a small shockwave",
     "bg": ("steel blue", "#466a8f", "deep navy black", "#0a1018")},
    {"id": "tornado", "name": "Tornado", "category": "elemental",
     "tags": ["wind", "storm", "aoe"],
     "desc": "Spinning wind funnel — wind AoE or movement skill.",
     "subject": "a swirling grey-teal tornado funnel with dust and wind streaks",
     "bg": ("storm teal", "#4f7f86", "deep charcoal", "#0a1214")},
    {"id": "fireball", "name": "Fireball", "category": "elemental",
     "tags": ["fire", "projectile", "spell"],
     "desc": "Classic molten projectile with a hot core and smoke trail.",
     "subject": "a glowing fireball, molten orange sphere with a hot white-yellow core and floating embers",
     "bg": ("warm amber", "#d97a1f", "deep crimson black", "#1a0a06")},
    {"id": "heal", "name": "Heal", "category": "support",
     "tags": ["heal", "nature", "restore"],
     "desc": "Soft green healing light with a leaf cross.",
     "subject": "a soft green healing cross made of leaves and gentle light",
     "bg": ("healing green", "#3f8f6a", "deep forest black", "#08140f")},
    {"id": "shield", "name": "Shield", "category": "support",
     "tags": ["shield", "defence", "guard"],
     "desc": "Reinforced shield icon for block and barrier skills.",
     "subject": "a sturdy blue-white metal shield with a bright rim",
     "bg": ("azure blue", "#3a6fa8", "dark navy", "#08121c")},
    {"id": "holy-light", "name": "Holy Light", "category": "elemental",
     "tags": ["holy", "light", "divine"],
     "desc": "Golden burst of divine light for smite and blessing skills.",
     "subject": "a golden burst of holy light with radiant rays and small sparkles",
     "bg": ("warm gold", "#d9a83f", "dark bronze", "#1a1206")},
    {"id": "ice-shard", "name": "Ice Shard", "category": "elemental",
     "tags": ["ice", "frost", "projectile"],
     "desc": "Sharp frozen crystal for frost bolts and ice spikes.",
     "subject": "a sharp jagged ice crystal shard with frosty mist",
     "bg": ("icy cyan", "#3f8fb8", "deep polar blue", "#07141c")},
    {"id": "poison", "name": "Poison", "category": "elemental",
     "tags": ["poison", "venom", "dot"],
     "desc": "Bubbling green venom for poison stacks and damage over time.",
     "subject": "a bubbling green poison drop with dripping venom and small bubbles",
     "bg": ("acid green", "#5f8f2f", "dark swamp", "#0c1406")},
    {"id": "shadow-bolt", "name": "Shadow Bolt", "category": "elemental",
     "tags": ["shadow", "dark", "projectile"],
     "desc": "Purple-black orb of shadow magic.",
     "subject": "a crackling purple-black shadow orb with dark tendrils",
     "bg": ("violet", "#5a3a8f", "near-black purple", "#0d0716")},
    {"id": "earth-spike", "name": "Earth Spike", "category": "elemental",
     "tags": ["earth", "stone", "spike"],
     "desc": "Rock spike erupting from the ground.",
     "subject": "a jagged stone earth spike erupting upward with dust and rubble",
     "bg": ("ochre brown", "#8a6a3f", "dark earth", "#140f08")},
    {"id": "lightning", "name": "Lightning", "category": "elemental",
     "tags": ["lightning", "storm", "spell"],
     "desc": "Fast electric bolt for chain and strike skills.",
     "subject": "a bright electric lightning bolt with branching arcs and sparks",
     "bg": ("electric violet-blue", "#5a5fbf", "dark storm", "#0a0a18")},
    {"id": "hammer-slam", "name": "Hammer Slam", "category": "attack",
     "tags": ["hammer", "slam", "physical"],
     "desc": "Heavy two-handed hammer slam with a ground impact burst.",
     "subject": "a heavy warhammer mid-slam with bright impact sparks and a shockwave ring",
     "bg": ("iron grey", "#6a6a72", "near-black", "#101014")},
    {"id": "axe-cleave", "name": "Axe Cleave", "category": "attack",
     "tags": ["axe", "cleave", "physical"],
     "desc": "Broad battle axe cleaving through with a gleaming edge.",
     "subject": "a broad battle axe with a gleaming steel edge and flying wood chips",
     "bg": ("rust red", "#8a4a2f", "charred dark", "#140a06")},
    {"id": "bow-shot", "name": "Bow Shot", "category": "attack",
     "tags": ["bow", "arrow", "ranged"],
     "desc": "Drawn bow with a nocked arrow, ready to fire.",
     "subject": "a drawn wooden bow with a nocked arrow and taut string, motion streaks",
     "bg": ("forest green", "#3f7a4a", "deep moss black", "#08120c")},
    {"id": "dagger-throw", "name": "Dagger Throw", "category": "attack",
     "tags": ["dagger", "throw", "ranged"],
     "desc": "Sharp thrown dagger with speed streaks.",
     "subject": "a sharp thrown dagger with bright motion streaks and a small glint",
     "bg": ("cold steel", "#5a6a7f", "deep slate", "#0a0e14")},
    {"id": "spear-thrust", "name": "Spear Thrust", "category": "attack",
     "tags": ["spear", "thrust", "physical"],
     "desc": "Long spear thrust forward with motion lines.",
     "subject": "a long spear thrusting forward with motion lines and a steel tip glint",
     "bg": ("bronze olive", "#7a6a3f", "dark earth", "#12100a")},
    {"id": "arcane-staff", "name": "Arcane Staff", "category": "attack",
     "tags": ["staff", "arcane", "magic"],
     "desc": "Wizard staff crowned with a glowing arcane crystal.",
     "subject": "a wooden wizard staff topped with a glowing blue arcane crystal and floating runes",
     "bg": ("arcane indigo", "#4a4a9a", "deep void", "#0a0a18")},
    {"id": "meteor", "name": "Meteor", "category": "elemental",
     "tags": ["fire", "meteor", "aoe"],
     "desc": "Blazing meteor crashing down with a fiery trail.",
     "subject": "a blazing meteor crashing downward with a fiery trail and impact burst",
     "bg": ("fire orange", "#b5501f", "charred black", "#160806")},
    {"id": "frost-nova", "name": "Frost Nova", "category": "elemental",
     "tags": ["ice", "nova", "aoe"],
     "desc": "Ring of ice shards bursting out from a frozen core.",
     "subject": "a ring of jagged ice shards bursting outward from a glowing frozen core",
     "bg": ("icy blue", "#3f7fa8", "deep polar black", "#061018")},
    {"id": "chain-lightning", "name": "Chain Lightning", "category": "elemental",
     "tags": ["lightning", "chain", "storm"],
     "desc": "Forked lightning arcing between electric nodes.",
     "subject": "forked lightning arcing between glowing blue electric nodes",
     "bg": ("electric indigo", "#4f4fb0", "dark storm black", "#080818")},
    {"id": "divine-smite", "name": "Divine Smite", "category": "elemental",
     "tags": ["holy", "smite", "divine"],
     "desc": "Hammer of light smiting down with radiant rays.",
     "subject": "a golden hammer of light smiting downward with radiant rays and sparkles",
     "bg": ("warm gold", "#c9a03f", "dark bronze", "#171006")},
    {"id": "entangling-roots", "name": "Entangling Roots", "category": "elemental",
     "tags": ["nature", "roots", "control"],
     "desc": "Thorny roots bursting from the ground and wrapping upward.",
     "subject": "thick green roots and thorny vines bursting from the ground and wrapping upward",
     "bg": ("moss green", "#4a7a35", "dark forest black", "#0a1206")},
    {"id": "life-drain", "name": "Life Drain", "category": "elemental",
     "tags": ["dark", "drain", "lifesteal"],
     "desc": "Shadow hand draining crimson life energy.",
     "subject": "a clawed shadow hand draining crimson life energy from a purple orb",
     "bg": ("dark violet", "#5a2f6f", "near-black purple", "#0c0612")},
    {"id": "regeneration", "name": "Regeneration", "category": "support",
     "tags": ["regen", "heal", "hot"],
     "desc": "Pulsing green regeneration aura with rising leaf sparkles.",
     "subject": "a soft green regeneration aura with rising leaf sparkles and a pulsing heart-like glow",
     "bg": ("emerald green", "#2f8f5a", "deep forest black", "#06140d")},
    {"id": "barrier", "name": "Barrier", "category": "support",
     "tags": ["barrier", "shield", "magic"],
     "desc": "Translucent blue magic barrier dome with runes.",
     "subject": "a translucent blue magic barrier dome with faint hexagonal runes",
     "bg": ("deep azure", "#2f5f9f", "near-black navy", "#06101c")},
]


def api_key():
    key = os.environ.get("OPENROUTER_API_KEY")
    if key:
        return key.strip()
    env = Path(os.environ.get("LOCALAPPDATA", "")) / "hermes" / ".env"
    for line in env.read_text(encoding="utf-8", errors="ignore").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("OPENROUTER_API_KEY not found")


def prompt_for(icon):
    cname, chex, ename, ehex = icon["bg"]
    return (
        "Painted RPG skill icon of " + icon["subject"] + ", centered. "
        "Background is a soft radial gradient: " + cname + " " + chex + " in the centre, "
        "fading smoothly to " + ename + " " + ehex + " at the edges. "
        + STYLE
    )


def generate(icon, key):
    payload = {"model": MODEL, "prompt": prompt_for(icon), "size": "1024x1024", "n": 1}
    req = urllib.request.Request(
        URL,
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://theassetbook.vercel.app",
            "X-Title": "the Asset Book icons",
        },
    )
    with urllib.request.urlopen(req, timeout=240) as r:
        data = json.loads(r.read().decode())
    if "error" in data:
        raise SystemExit("OpenRouter error: " + json.dumps(data["error"]))
    item = data["data"][0]
    raw = base64.b64decode(item["b64_json"])
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    return img, data.get("usage", {})


def main():
    key = api_key()
    only = set(sys.argv[1:])
    metas = []
    total = 0.0
    for icon in ICONS:
        if only and icon["id"] not in only:
            metas.append({k: icon[k] for k in ("id", "name", "category", "tags", "desc")})
            continue
        print("generating", icon["id"], "...", flush=True)
        img, usage = generate(icon, key)
        cost = float(usage.get("cost") or 0)
        total += cost
        img = img.resize((512, 512), Image.LANCZOS)
        img.save(ICON_DIR / (icon["id"] + ".png"), optimize=True)
        metas.append({k: icon[k] for k in ("id", "name", "category", "tags", "desc")})
        print("  saved %s.png  (%dx%d)  $%.4f" % (icon["id"], img.width, img.height, cost), flush=True)

    for m in metas:
        m["description"] = m.pop("desc")
        m["file"] = "assets/icons/%s.png" % m["id"]

    existing = []
    if ICONS_JSON.exists():
        try:
            existing = json.loads(ICONS_JSON.read_text(encoding="utf-8")).get("icons", [])
        except Exception:
            existing = []
    skill_ids = {icon["id"] for icon in ICONS}
    extras = [m for m in existing if m.get("id") not in skill_ids]
    merged = metas + extras

    ICONS_JSON.write_text(json.dumps({"icons": merged}, indent=2), encoding="utf-8")
    print("wrote", ICONS_JSON, "(%d icons)  total $%.2f" % (len(merged), total))


if __name__ == "__main__":
    main()
