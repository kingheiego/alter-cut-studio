"""Check one proposed shot list. Does not infer facts or submit prompts."""
import json
import math
import sys
from pathlib import Path

FIELDS = "id intent references subject scene composition camera lighting action continuity sound limits prompt".split()


def check(shots):
    if not isinstance(shots, list) or not shots:
        raise ValueError("缺少鏡頭清單")
    seen = set()
    errors = []
    for n, shot in enumerate(shots, 1):
        if not isinstance(shot, dict):
            raise ValueError(f"第 {n} 鏡不是物件")
        for key in FIELDS:
            v = shot.get(key)
            if not isinstance(v, str) or v.strip().lower() in ("", "…", "...", "同上", "同前", "同a", "同 a", "tbd", "n/a"):
                errors.append(f"第 {n} 鏡補齊 {key}")
        sid = str(shot.get("id")).strip()
        if sid in seen:
            errors.append(f"第 {n} 鏡重複編號 {sid}")
        seen.add(sid)
        a, b = shot.get("start"), shot.get("end")
        if not all(type(v) in (int, float) and math.isfinite(v) for v in (a, b)) or not 0 <= a < b:
            errors.append(f"第 {n} 鏡時段錯誤")
    if errors:
        raise ValueError("\n".join(errors))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("check_prompts.py LEDGER.json")
    try:
        data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
        check(data.get("shots") if isinstance(data, dict) else None)
    except (OSError, ValueError) as exc:
        sys.exit(str(exc))
    print("欄位及時間格式通過；仍需內容核對")
