#!/usr/bin/env python3
"""逐格取證：讀真實 PTS、逐秒報覆蓋、逐格搵硬切同閃格，輸出有編號嘅接觸表。

  frame_ledger.py extract clip.mp4 --out evidence
  frame_ledger.py extract bts.mp4 --out inner --start 4.2 --end 19.8 --quad 21,14,78,16,77,83,22,81 --inner-size 720x1280
  frame_ledger.py review evidence --sheets 1-6 --by "模型或人名"
  frame_ledger.py status evidence

抽咗檔唔等於已經分析：未用 review 登記嘅畫格，一律當未睇。
需要 Python 3.10+、Pillow、ffmpeg 5.1+、ffprobe。只讀原片，唔會上載。
連續幾格都大變會合成一個 burst（可能係轉場、急推或者逐格換圖），唔會逐格當做一刀。
同一張圖重複幾格會照實報 effective_fps，唔會當係唔同畫格。
限制：自動只認硬切同一至兩格閃入；疊化、遮罩同甩鏡要由睇片嗰位逐格判斷。--quad 係固定四角，螢幕會郁就分段做。
"""
import argparse, hashlib, json, statistics, subprocess, sys
from collections import Counter, defaultdict
from fractions import Fraction
from pathlib import Path

TARGET, FLOOR, GRAY, COLS, PER_SHEET, NEAR, SAME = 24, 15, 48, 6, 24, 3, 0.02


def die(text):
    sys.exit(f"frame_ledger: {text}")


def ffprobe(video, *args):
    p = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", *args, "-of", "json", str(video)], capture_output=True, text=True)
    if p.returncode:
        die(p.stderr.strip() or "ffprobe 讀唔到呢條片")
    return json.loads(p.stdout)


def rate(text):
    try:
        return float(Fraction(text))
    except (ValueError, ZeroDivisionError):
        return 0.0


def probe(video):
    d = ffprobe(video, "-show_streams", "-show_format")
    if not d.get("streams"):
        die("冇影片軌")
    s = d["streams"][0]
    turn = next((x["rotation"] for x in s.get("side_data_list", []) if "rotation" in x), 0)
    w, h = (s["height"], s["width"]) if int(turn) % 180 else (s["width"], s["height"])
    raw = ffprobe(video, "-show_entries", "frame=best_effort_timestamp,best_effort_timestamp_time").get("frames", [])
    if not raw or any("best_effort_timestamp_time" not in f for f in raw):
        die("有畫格冇時間戳，唔可以估時間")
    frames = [(int(f["best_effort_timestamp"]), float(f["best_effort_timestamp_time"])) for f in raw]
    if any(b[0] <= a[0] for a, b in zip(frames, frames[1:])):
        die("時間戳有重複或倒退，要先檢查原片")
    audio = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_name,channels,sample_rate", "-of", "json", str(video)], capture_output=True, text=True)
    return {"width": w, "height": h, "codec": s.get("codec_name"), "time_base": s["time_base"], "nominal_fps": round(rate(s["r_frame_rate"]), 4),
            "average_fps": round(rate(s["avg_frame_rate"]), 4), "audio": json.loads(audio.stdout or "{}").get("streams", [])}, frames


def decode(video, vf, w, h, fmt):
    """順序解碼每個原生畫格；唔補格、唔跳格。"""
    size = w * h * (1 if fmt == "gray" else 3)
    p = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", "-i", str(video), "-map", "0:v:0", "-fps_mode", "passthrough", "-vf", f"{vf}scale={w}:{h}:flags=area,format={fmt}", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    try:
        while True:
            b = p.stdout.read(size)
            if not b:
                break
            if len(b) < size:
                die("解碼中途斷咗")
            yield b
    finally:
        p.stdout.close()
        p.wait()


def gap(a, b):
    return sum(abs(x - y) for x, y in zip(a, b)) / len(a)


def find_events(small):
    n, d = len(small), [0.0] + [gap(a, b) for a, b in zip(small, small[1:])]

    def jump(i):
        near = sorted(d[j] for j in range(max(1, i - 4), min(n, i + 5)) if j != i)
        # 用四分位而唔用中位：連續快切時，隔籬都係高位
        calm = near[len(near) // 4] if near else 0
        return d[i] >= 8 and d[i] > calm * 2.5 + 4

    hits, out, i = {i for i in range(1, n) if jump(i)}, [], 1
    while i < n:
        if i in hits:
            back = next((k for k in (1, 2) if i + k in hits and gap(small[i - 1], small[i + k]) < d[i] * 0.35), 0)
            run = i
            while not back and run + 1 in hits:
                run += 1
            size = back or run - i + 1
            out.append({"kind": "flash" if back else "burst" if run > i else "cut", "pos": i, "frames": size, "strength": round(max(d[i:i + size]), 2)})
            i += size + 1 if back else size
        else:
            i += 1
    return d, out


def spread(items, count):
    if len(items) <= count:
        return set(items)
    return {items[round(k * (len(items) - 1) / (count - 1))] for k in range(count)}


def ranges(text):
    out = set()
    for part in str(text).split(","):
        a, _, b = part.partition("-")
        out |= set(range(int(a), int(b or a) + 1))
    return out


def extract(a):
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        die("要先裝 Pillow")
    video, out = Path(a.video), Path(a.out)
    if not video.is_file():
        die("搵唔到影片")
    if out.exists() and any(out.iterdir()):
        die(f"{out} 唔係空資料夾；舊證據唔會覆蓋")
    info, frames = probe(video)
    t0, vf, W, H = frames[0][1], "", info["width"], info["height"]
    if a.quad:
        q = [float(x) for x in a.quad.split(",")]
        if len(q) != 8 or not a.inner_size:
            die("--quad 要八個百分比（左上、右上、右下、左下），兼要 --inner-size 闊x高")
        tl, tr, br, bl = [(q[i] / 100 * W, q[i + 1] / 100 * H) for i in range(0, 8, 2)]
        vf = "perspective=" + ":".join(f"{v:.3f}" for p in (tl, tr, bl, br) for v in p) + ":sense=source,"
        W, H = map(int, a.inner_size.lower().split("x"))
    keep = [i for i, (_, t) in enumerate(frames) if t - t0 >= a.start - 1e-6 and (a.end is None or t - t0 < a.end - 1e-6)]
    if len(keep) < 2:
        die("揀嘅範圍少過兩格")
    kept, small, count = set(keep), [], 0
    for i, b in enumerate(decode(video, vf, GRAY, GRAY, "gray")):
        count += 1
        if i in kept:
            small.append(b)
    if count != len(frames):
        die(f"解碼到 {count} 格，但時間戳有 {len(frames)} 格；對唔上就唔出證據")
    delta, events = find_events(small)
    steps = [frames[b][1] - frames[a_][1] for a_, b in zip(keep, keep[1:])]
    mid = statistics.median(steps)
    odd = sum(abs(s - mid) > mid * 0.1 for s in steps)
    vfr = odd >= max(2, len(steps) * 0.01)
    rel = [frames[i][1] - t0 for i in keep]                 # 檔案入面嘅時間
    inner = [t - rel[0] for t in rel]                       # 揀咗範圍後，由零開始嘅時間
    buckets, near = defaultdict(list), set()
    for p, t in enumerate(inner):
        buckets[int(t + 1e-6)].append(p)
    for e in events:
        near |= set(range(max(0, e["pos"] - NEAR), min(len(keep), e["pos"] + e["frames"] + NEAR)))
    picked, seconds, total = set(), [], inner[-1] + mid
    for s in range(int(total - 1e-6) + 1):
        here = buckets.get(s, [])
        fresh = [p for p in here if p == 0 or delta[p] > SAME]
        take = spread(fresh, TARGET) | (near & set(here))
        if len(take) < TARGET:  # 畫面靜止嗰陣照樣留足時間點，但唔會當係唔同畫格
            take |= spread(here, TARGET)
        picked |= take
        whole = total >= s + 1 - mid * 0.5
        why = "" if len(take) >= min(TARGET, FLOOR) else "最後未滿一秒" if not whole else "原片呢一秒本身少過 15 格，已全部讀取"
        seconds.append({"second": s, "native": len(here), "extracted": len(take), "not_extracted": len(here) - len(take), "distinct": len(fresh),
                        "changed": sum(delta[p] > 0 for p in here), "reviewed": 0, "meets_floor": len(take) >= FLOOR, "reason": why})
    # 只由有郁動嘅完整一秒計實際換圖速度；全靜嘅一秒答唔到呢條問題
    moving = [s["distinct"] / s["native"] for s in seconds if s["native"] >= 8 and s["distinct"] >= s["native"] * 0.25]
    pace = statistics.median(moving) if moving else None
    out.mkdir(parents=True, exist_ok=True)
    (out / "sheets").mkdir()
    (out / "events").mkdir()
    order = sorted(picked)
    sheet_of = {p: k // PER_SHEET + 1 for k, p in enumerate(order)}
    tw = 240 if H >= W else 320
    th = max(2, round(tw * H / W))
    font = ImageFont.load_default(15)
    marks = {}
    for e in events:
        for k in range(e["frames"]):
            marks[e["pos"] + k] = e["kind"]
    want, page, pos = {keep[p]: p for p in order}, None, 0
    for i, b in enumerate(decode(video, vf, tw, th, "rgb24")):
        if i not in want:
            continue
        p, k = want[i], pos % PER_SHEET
        if k == 0:
            rows = (min(PER_SHEET, len(order) - pos) + COLS - 1) // COLS
            page = Image.new("RGB", (COLS * (tw + 6), rows * (th + 26)), "#f6f6f4")
            pen = ImageDraw.Draw(page)
        x, y = k % COLS * (tw + 6) + 3, k // COLS * (th + 26)
        page.paste(Image.frombytes("RGB", (tw, th), b), (x, y + 22))
        pen.text((x, y + 2), f"f{i:06d}  {inner[p]:.3f}s" + (f"  {marks[p].upper()}" if p in marks else ""), fill="#b3261e" if p in marks else "#222222", font=font)
        pos += 1
        if pos % PER_SHEET == 0 or pos == len(order):
            page.save(out / "sheets" / f"sheet-{(pos - 1) // PER_SHEET + 1:04d}.jpg", quality=90)
    scale = min(1, 1280 / max(W, H))
    fw, fh, full = round(W * scale), round(H * scale), {}
    for n, e in enumerate(events, 1):
        e["id"] = f"E{n:03d}"
        e["images"] = []
        for tag, p in (("before", e["pos"] - 1), ("at", e["pos"]), ("after", min(len(keep) - 1, e["pos"] + e["frames"]))):
            name = f"{e['id']}-{e['kind']}-{tag}-f{keep[p]:06d}.jpg"
            full.setdefault(keep[p], []).append(name)
            e["images"].append(f"events/{name}")
    if full:
        for i, b in enumerate(decode(video, vf, fw, fh, "rgb24")):
            for name in full.get(i, []):
                Image.frombytes("RGB", (fw, fh), b).save(out / "events" / name, quality=92)
    with (out / "frames.jsonl").open("w", encoding="utf-8") as fp:
        for p, i in enumerate(keep):
            fp.write(json.dumps({"frame": i, "pts": frames[i][0], "file_time": round(rel[p], 6), "time": round(inner[p], 6), "change": round(delta[p], 3),
                                 "extracted": p in picked, "sheet": sheet_of.get(p), **({"event": marks[p]} if p in marks else {})}) + "\n")
    for e in events:
        p = e.pop("pos")
        e.update(frame=keep[p], pts=frames[keep[p]][0], time=round(inner[p], 6), file_time=round(rel[p], 6), basis="measured")
    sha = hashlib.sha256()
    with video.open("rb") as fp:
        for part in iter(lambda: fp.read(1 << 20), b""):
            sha.update(part)
    cover = {"schema": "alter.frames/1", "source": {"name": video.name, "sha256": sha.hexdigest(), "bytes": video.stat().st_size, **info, "native_frames": len(frames), "first_pts": frames[0][0]},
             "range": {"start": round(rel[0], 6), "end": round(rel[0] + total, 6), "duration": round(total, 6), "native_frames": len(keep), "quad": a.quad or None, "size": [W, H]},
             "variable_frame_rate": vfr, "low_frame_rate": any("少過 15" in s["reason"] for s in seconds), "effective_fps": round(pace * len(keep) / total, 1) if pace else None, "repeated_frames": bool(pace and pace < 0.7),
             "extracted_frames": len(order), "distinct_extracted": sum(p == 0 or delta[p] > SAME for p in order), "reviewed_frames": 0,
             "sheets": max(sheet_of.values()), "seconds": seconds, "events": events,
             "limits": ["自動只認硬切同一至兩格閃入", "疊化、遮罩、甩鏡、字幕內容同聲音要另外睇同聽", "extracted 只代表抽咗檔，reviewed 先代表有人或模型睇過"]}
    (out / "coverage.json").write_text(json.dumps(cover, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "reviews.jsonl").touch()
    report(out)


def load(out):
    f = Path(out) / "coverage.json"
    if not f.is_file():
        die("呢個資料夾冇 coverage.json")
    return json.loads(f.read_text(encoding="utf-8")), [json.loads(x) for x in (Path(out) / "frames.jsonl").open(encoding="utf-8")]


def review(a):
    cover, rows = load(a.out)
    asked = ranges(a.sheets)
    if not asked or min(asked) < 1 or max(asked) > cover["sheets"]:
        die(f"接觸表得 1 至 {cover['sheets']}")
    with (Path(a.out) / "reviews.jsonl").open("a", encoding="utf-8") as fp:
        fp.write(json.dumps({"sheets": sorted(asked), "by": a.by, "note": a.note}, ensure_ascii=False) + "\n")
    seen = set()
    for x in (Path(a.out) / "reviews.jsonl").open(encoding="utf-8"):
        seen |= set(json.loads(x)["sheets"])
    tally = Counter(int(r["time"] + 1e-6) for r in rows if r["sheet"] in seen)
    for s in cover["seconds"]:
        s["reviewed"] = tally[s["second"]]
    cover["reviewed_frames"] = sum(tally.values())
    (Path(a.out) / "coverage.json").write_text(json.dumps(cover, ensure_ascii=False, indent=1), encoding="utf-8")
    report(a.out)


def report(out):
    c, _ = load(out)
    lows = [s["second"] for s in c["seconds"] if not s["meets_floor"]]
    print(json.dumps({"out": str(out), "native": c["range"]["native_frames"], "extracted": c["extracted_frames"], "reviewed": c["reviewed_frames"], "sheets": c["sheets"], "vfr": c["variable_frame_rate"], "effective_fps": c.get("effective_fps"), "repeated_frames": c.get("repeated_frames"),
                      "seconds_below_15": lows, "events": dict(Counter(e["kind"] for e in c["events"])), "complete": c["reviewed_frames"] == c["extracted_frames"]}, ensure_ascii=False))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)
    e = s.add_parser("extract")
    e.add_argument("video")
    e.add_argument("--out", required=True)
    e.add_argument("--start", type=float, default=0)
    e.add_argument("--end", type=float)
    e.add_argument("--quad", help="片中螢幕四角百分比：左上、右上、右下、左下")
    e.add_argument("--inner-size", help="校正後畫面大小，例如 720x1280")
    e.set_defaults(run=extract)
    r = s.add_parser("review")
    r.add_argument("out")
    r.add_argument("--sheets", required=True)
    r.add_argument("--by", required=True)
    r.add_argument("--note", default="")
    r.set_defaults(run=review)
    t = s.add_parser("status")
    t.add_argument("out")
    t.set_defaults(run=lambda a: report(a.out))
    a = p.parse_args()
    a.run(a)


if __name__ == "__main__":
    main()
