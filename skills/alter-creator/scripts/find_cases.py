"""Read-only local search; never downloads media or follows links in an index."""
import argparse
import json
import sys
from pathlib import Path


def search(items, terms, kind, hooks=None):
    details = {x["uid"]: x for x in hooks or [] if x.get("kind") == "video" and x.get("ready") is True}
    keys = ("title", "first", "why", "type", "search", "groups")
    terms = {t.strip().casefold() for t in terms if t.strip()}
    hits = {}
    for row in items:
        uid = row.get("uid")
        if not uid or row.get("ready") is not True or row.get("kind") != kind:
            continue
        detail = details.get(uid, {}) if kind == "video" else {}
        if hooks is not None and kind == "video" and not detail:
            continue
        content = " ".join(str(r.get(k, "")) for r in (row, detail) for k in keys).casefold()
        score = sum(term in content for term in terms)
        if score and score > hits.get(uid, {}).get("matches", 0):
            hits[uid] = dict(uid=uid, matches=score, title=row.get("title"), kind=kind,
                             evidence="hooks+index" if detail else "index")
    return sorted(hits.values(), key=lambda h: (-h["matches"], h["uid"]))[:3]


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("index")
    p.add_argument("terms", nargs="+")
    p.add_argument("--kind", choices=["video", "image"], default="video")
    args = p.parse_args()
    data = json.load(sys.stdin) if args.index == "-" else json.loads(Path(args.index).read_text(encoding="utf-8"))
    hooks = data.get("hooks")
    if args.index != "-" and args.kind == "video":
        sibling = Path(args.index).with_name("hooks.json")
        if sibling.is_file():
            hooks = json.loads(sibling.read_text(encoding="utf-8"))["items"]
    print(json.dumps(search(data["items"], args.terms, args.kind, hooks), ensure_ascii=False))
