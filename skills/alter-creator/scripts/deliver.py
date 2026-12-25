"""Copy an exact, pre-approved release and its selected assets. Never move sources."""
import argparse
import hashlib
import json
import os
import re
import shutil
import stat
import tempfile
import unicodedata
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(path):
    require(path.is_file() and path.stat().st_size, f"檔案不存在或空白：{path}")
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def root(raw):
    p = Path(raw)
    require(p.is_absolute() and p.is_dir(), f"需既有絕對目錄：{p}")
    return p.resolve(strict=True)


def child(base, raw, *, source=False):
    require(isinstance(raw, str) and "\\" not in raw and "\0" not in raw and ":" not in raw, "無效路徑")
    p = base
    for i, part in enumerate(raw.split("/")):
        version_dir = source and i == 0 and part == ".video-production"
        require(part.strip() and (version_dir or not part.startswith(".")), f"無效路徑：{raw}")
        p = p / part
        require(not p.is_symlink() and not (p.exists() and
                getattr(p.lstat(), "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT),
                f"不跟隨連結：{p}")
        if p != base / raw:
            require(not p.exists() or p.is_dir(), f"目錄被佔用：{p}")
    return p


def deliver(plan, apply=False):
    for field in ("brand", "work", "revision", "name"):
        require(isinstance(plan.get(field), str) and plan[field].strip(), f"欠 {field}")
    src, dest = root(plan["source"]), root(plan["destination"])
    name = plan["name"]
    require("/" not in name and name == name.strip(), "作品名只可一層")
    final = plan["final"]
    suffix = Path(final["path"]).suffix
    require(suffix.lower() in {".mp4", ".mov", ".m4v", ".webm", ".mkv"}, "定稿必須是影片")
    assets = plan.get("assets", [])
    require(isinstance(assets, list), "assets 必須逐檔列出")
    entries = [(a, f"素材/{name}/{a['to']}") for a in assets]
    entries.append((final, name + suffix))
    jobs, seen = [], set()
    for item, rel in entries:
        source, target = child(src, item["path"], source=True), child(dest, rel)
        key = unicodedata.normalize("NFC", rel).casefold()
        require(not any(k == key or k.startswith(key + "/") or key.startswith(k + "/") for k in seen),
                f"重複或衝突的目的地：{rel}")
        seen.add(key)
        expected = item["sha256"]
        require(re.fullmatch(r"[a-f0-9]{64}", expected) and digest(source) == expected,
                f"來源指紋不符：{source}")
        exists = target.exists()
        require(not exists or digest(target) == expected, f"同名異檔，停止：{target}")
        jobs.append((source, target, expected, exists))

    if apply:
        for source, target, expected, exists in jobs:
            if not exists:
                target.parent.mkdir(parents=True, exist_ok=True)
                child(dest, target.relative_to(dest).as_posix())
                # Stage on the target filesystem; link is atomic and never overwrites.
                with tempfile.TemporaryDirectory(dir=target.parent, prefix=".delivery-") as staging:
                    staged = Path(staging) / "content"
                    with source.open("rb") as stream, staged.open("xb") as tmp:
                        shutil.copyfileobj(stream, tmp)
                        tmp.flush()
                        os.fsync(tmp.fileno())
                    require(digest(staged) == expected, "複製中來源變更")
                    os.link(staged, target)
            require(not target.is_symlink() and digest(target) == expected, f"讀回失敗：{target}")
    return {"brand": plan["brand"], "work": plan["work"], "revision": plan["revision"],
            "mode": "verified-copy" if apply else "preview",
            "final": str(jobs[-1][1]), "assets": str(dest / "素材" / name) if assets else None,
            "files": [{"source": str(a), "target": str(b), "bytes": a.stat().st_size,
                       "sha256": h, "reuse": old} for a, b, h, old in jobs]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan", type=Path)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    try:
        result = deliver(json.loads(args.plan.read_text(encoding="utf-8")), args.apply)
        print(json.dumps(result, ensure_ascii=False, indent=2))
    except (KeyError, TypeError, ValueError, OSError) as error:
        parser.exit(1, f"未完成：{error}\n")
