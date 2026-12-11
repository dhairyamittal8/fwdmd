# Cross-language keyword parity: when an entry names an ingredient, organ or illness in one language, give it the
# same word in the others (English and Hinglish, Hindi, Bengali). Reads data/keyword-parity.json and adds the missing
# forms to data/offline-aliases.json. Safe to run again: it adds nothing that is already there.
# Usage: python3 scripts/keyword_parity.py [--dry]
import json, os, sys

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
concepts = json.load(open(os.path.join(root, "data/keyword-parity.json"), encoding="utf8"))["concepts"]
ev = json.load(open(os.path.join(root, "data/evidence.json"), encoding="utf8"))
alp = os.path.join(root, "data/offline-aliases.json")
al = json.load(open(alp, encoding="utf8"))
added = {}
for e in ev:
    have = {w.lower() for w in e["keywords"]} | {w.lower() for w in al.get(e["id"], [])}
    for c in concepts:
        forms = c["en"] + c["hi"] + c["bn"]
        if not any(f.lower() in have for f in forms):
            continue
        new = [f for f in forms if f.lower() not in have]
        if new:
            al.setdefault(e["id"], []).extend(new)
            have |= {f.lower() for f in new}
            added.setdefault(e["id"], []).extend(new)
if "--dry" not in sys.argv:
    with open(alp, "w", encoding="utf8") as f:
        f.write(json.dumps(al, ensure_ascii=False, indent=1) + "\n")
print(sum(len(v) for v in added.values()), "words added to", len(added), "entries")
