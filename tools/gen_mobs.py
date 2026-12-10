"""Generate the Mobs / Bosses bestiary with Muse Image (OpenRouter /api/v1/images).

Usage: python tools/gen_mobs.py [id ...]
Saves 1024px white-background images in assets/mobs/raw/<id>.png.
"""
import base64
import io
import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "mobs" / "raw"
OUT.mkdir(parents=True, exist_ok=True)
MODEL = "meta/muse-image"
URL = "https://openrouter.ai/api/v1/images"

STYLE = (
    "Stylized anime cartoon, semi-realistic teen/adult proportions for humanoids (NOT chibi, "
    "not super-deformed), thick black outlines, flat colors with simple cel shadows. "
    "Enemy for a fantasy RPG bestiary, ready to fight. "
    "Pure WHITE background with nothing else: no floor, no ground shadow, no puddle, no goo stain, "
    "no environment. Full body uncropped and centered with clean margin, single character only. "
    "No text, no letters, no border, no frame, no UI, no grid, no multiple characters."
)

MOBS = [
    {"id": "slime", "kind": "mob", "name": "Slime", "tags": ["ooze", "starter", "green"],
     "subject": "a green slime monster", "desc": "sly grin with small fangs, narrowed eyes, two tiny back spikes, goo dripping from its body"},
    {"id": "goblin", "kind": "mob", "name": "Goblin", "tags": ["humanoid", "dagger", "green"],
     "subject": "a small goblin cutthroat", "desc": "green skin, pointed ears, leather straps, rusty dagger in hand, sneaky crouch"},
    {"id": "werewolf", "kind": "mob", "name": "Werewolf", "tags": ["beast", "claws", "moon"],
     "subject": "a hunched werewolf", "desc": "grey fur, glowing yellow eyes, long claws, torn trousers, snarling"},
    {"id": "skeleton-archer", "kind": "mob", "name": "Skeleton Archer", "tags": ["undead", "archer", "bones"],
     "subject": "a skeleton archer", "desc": "bone bow drawn, quiver on the back, tattered hood, glowing eye sockets"},
    {"id": "orc", "kind": "mob", "name": "Orc", "tags": ["humanoid", "brute", "club"],
     "subject": "a bulky orc brute", "desc": "green skin, tusks, iron shoulder pad, spiked wooden club raised"},
    {"id": "imp", "kind": "mob", "name": "Imp", "tags": ["demon", "fire", "small"],
     "subject": "a small fire imp", "desc": "red skin, little horns, bat wings, flaming hands, mischievous grin"},
    {"id": "toxic-mushroom", "kind": "mob", "name": "Toxic Mushroom", "tags": ["plant", "poison", "fungus"],
     "subject": "a walking toxic mushroom creature", "desc": "purple spotted cap, little legs, spore puffs, angry face under the cap"},
    {"id": "giant-spider", "kind": "mob", "name": "Giant Spider", "tags": ["beast", "venom", "arachnid"],
     "subject": "a giant cave spider", "desc": "black chitin, red eyes, eight hairy legs, dripping fangs"},
    {"id": "wraith", "kind": "mob", "name": "Wraith", "tags": ["undead", "ghost", "curse"],
     "subject": "a floating wraith", "desc": "tattered hood, hollow face, blue soul flame, ghostly claws, no legs"},
    {"id": "cave-troll", "kind": "mob", "name": "Cave Troll", "tags": ["giant", "brute", "rock"],
     "subject": "a cave troll", "desc": "grey warty skin, huge fists, mossy back, broken stone club"},
    {"id": "dragon", "kind": "boss", "name": "Dragon", "tags": ["boss", "fire", "wings"],
     "subject": "an ancient red dragon", "desc": "spread wings, scaled body, horned head, flaming maw, clawed stance"},
    {"id": "lich", "kind": "boss", "name": "Lich", "tags": ["boss", "undead", "mage"],
     "subject": "a skeletal lich sorcerer", "desc": "crown, floating tattered robes, bone staff with green soul fire"},
    {"id": "demon-lord", "kind": "boss", "name": "Demon Lord", "tags": ["boss", "demon", "fire"],
     "subject": "a towering demon lord", "desc": "huge horns, muscular red body, bat wings, flaming greatsword"},
    {"id": "stone-giant", "kind": "boss", "name": "Stone Giant", "tags": ["boss", "giant", "earth"],
     "subject": "a stone giant", "desc": "body made of cracked boulders, glowing amber eyes, massive fists"},
    {"id": "hydra", "kind": "boss", "name": "Hydra", "tags": ["boss", "beast", "multihead"],
     "subject": "a three-headed hydra", "desc": "three serpent heads, green scales, frilled necks, dripping venom"},
    {"id": "black-knight", "kind": "boss", "name": "Black Knight", "tags": ["boss", "armored", "sword"],
     "subject": "a black knight", "desc": "dark spiked plate armor, glowing red visor, massive greatsword"},
    {"id": "necromancer", "kind": "boss", "name": "Necromancer", "tags": ["boss", "undead", "summoner"],
     "subject": "a necromancer", "desc": "dark hooded robes, skull staff, purple summoning flame, bone charms"},
    {"id": "beholder", "kind": "boss", "name": "Beholder", "tags": ["boss", "aberration", "eyes"],
     "subject": "a beholder", "desc": "giant floating eye, toothy mouth, many eyestalks, arcane glow"},
    {"id": "vampire-lord", "kind": "boss", "name": "Vampire Lord", "tags": ["boss", "undead", "noble"],
     "subject": "a vampire lord", "desc": "pale noble face, red eyes, high collar cape, clawed hands, fangs"},
    {"id": "treant-colossus", "kind": "boss", "name": "Treant Colossus", "tags": ["boss", "plant", "giant"],
     "subject": "a colossal treant", "desc": "walking ancient tree, bark armor, glowing green eyes, root fists"},
]


def prompt_for(m):
    return ("Full-body character illustration of " + m["subject"] + ": " + m["desc"] + ". " + STYLE)


def api_key():
    key = os.environ.get("OPENROUTER_API_KEY")
    if key:
        return key.strip()
    env = Path(os.environ.get("LOCALAPPDATA", "")) / "hermes" / ".env"
    for line in env.read_text(encoding="utf-8", errors="ignore").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("OPENROUTER_API_KEY not found")


def generate(m, key):
    payload = {"model": MODEL, "prompt": prompt_for(m), "size": "1024x1024", "n": 1}
    req = urllib.request.Request(
        URL,
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://theassetbook.vercel.app",
            "X-Title": "the Asset Book mobs",
        },
    )
    with urllib.request.urlopen(req, timeout=240) as r:
        data = json.loads(r.read().decode())
    if "error" in data:
        raise RuntimeError(json.dumps(data["error"]))
    raw = base64.b64decode(data["data"][0]["b64_json"])
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    img.save(OUT / (m["id"] + ".png"), optimize=True)
    return float((data.get("usage") or {}).get("cost") or 0)


def main():
    key = api_key()
    only = set(sys.argv[1:])
    targets = [m for m in MOBS if not only or m["id"] in only]
    total = 0.0
    errors = []
    with ThreadPoolExecutor(max_workers=3) as pool:
        jobs = {pool.submit(generate, m, key): m for m in targets}
        for fut in jobs:
            pass
        from concurrent.futures import as_completed
        for fut in as_completed(jobs):
            m = jobs[fut]
            try:
                cost = fut.result()
                total += cost
                print("ok %-18s $%.4f" % (m["id"], cost), flush=True)
            except Exception as exc:
                errors.append(m["id"])
                print("FAIL", m["id"], str(exc)[:200], flush=True)
    print("done: %d images, $%.2f, %d errors" % (len(targets) - len(errors), total, len(errors)))
    if errors:
        print("retry:", " ".join(errors))


if __name__ == "__main__":
    main()
