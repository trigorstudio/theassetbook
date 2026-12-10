"""Translate French 2D effect descriptions to English, keep the French original.

Usage: python tools/translate_effects.py
Writes meta.description (EN) and meta.description_fr (original FR).
"""
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EFF = ROOT / "assets" / "effects" / "2d"
FR_RE = re.compile(r"[àâçéèêëîïôûùüÿœ]", re.I)


def api_key():
    key = os.environ.get("OPENROUTER_API_KEY")
    if key:
        return key.strip()
    env = Path(os.environ.get("LOCALAPPDATA", "")) / "hermes" / ".env"
    for line in env.read_text(encoding="utf-8", errors="ignore").splitlines():
        if line.startswith("OPENROUTER_API_KEY="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("OPENROUTER_API_KEY not found")


def collect():
    items = []
    for p in sorted(EFF.rglob("meta.json")):
        meta = json.loads(p.read_text(encoding="utf-8"))
        if meta.get("description") and FR_RE.search(meta["description"]):
            items.append((p, meta))
    return items


def translate(items, key):
    payload_items = [{"id": m["id"], "text": m["description"]} for _, m in items]
    prompt = (
        "Translate these game VFX descriptions from French to natural concise English. "
        "Keep the tone punchy and game-oriented, keep terms like AoE, buff, proc. "
        "Return ONLY a JSON array of objects {\"id\": ..., \"en\": ...} in the same order.\n\n"
        + json.dumps(payload_items, ensure_ascii=False)
    )
    body = {
        "model": "google/gemini-2.5-flash-lite",
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.2,
    }
    req = urllib.request.Request(
        "https://openrouter.ai/api/v1/chat/completions",
        data=json.dumps(body).encode(),
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://theassetbook.vercel.app",
            "X-Title": "Asset Book translation",
        },
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        data = json.loads(r.read().decode())
    text = data["choices"][0]["message"]["content"].strip()
    text = re.sub(r"^```(?:json)?|```$", "", text, flags=re.M).strip()
    return json.loads(text)


def main():
    key = api_key()
    items = collect()
    if not items:
        print("nothing to translate")
        return
    print("translating", len(items), "descriptions ...")
    out = translate(items, key)
    by_id = {row["id"]: row["en"] for row in out}
    changed = 0
    for path, meta in items:
        en = by_id.get(meta["id"])
        if not en:
            print("missing translation:", meta["id"])
            continue
        meta["description_fr"] = meta["description"]
        meta["description"] = en.strip()
        path.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
        changed += 1
    print("updated", changed, "meta.json (description EN + description_fr)")


if __name__ == "__main__":
    main()
