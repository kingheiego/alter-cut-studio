"""Read sampled on-screen text, never speech. Print JSON lines with sample times."""
import argparse
import json
import math
from pathlib import Path
import subprocess
import sys


def ocr(args):
    if not math.isfinite(args.step) or args.step <= 0:
        sys.exit("--step must be a finite positive sample interval")
    src = args.clip.resolve(strict=True)
    meta = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(src)
    ]))
    video = next((s for s in meta["streams"] if s["codec_type"] == "video"
                  and not s.get("disposition", {}).get("attached_pic")), None)
    if not video:
        sys.exit("NO_VIDEO: no visible words can be recovered")
    duration = float(video.get("duration", meta["format"].get("duration", "nan")))
    if not math.isfinite(duration) or duration <= 0:
        sys.exit("UNKNOWN_DURATION: inspect the clip manually")
    langs = subprocess.check_output(["tesseract", "--list-langs"], text=True).splitlines()
    if not set(args.lang.split("+")).issubset(set(langs)):
        sys.exit("OCR_LANGUAGE_UNAVAILABLE: choose installed language data or use vision")
    pending = None
    count = 0
    for idx in range(math.ceil(duration / args.step)):
        t = round(idx * args.step, 6)
        cmd = ["ffmpeg", "-nostdin", "-v", "error", "-ss", str(t), "-i", str(src),
               "-map", f"0:{video['index']}", "-frames:v", "1"]
        if args.crop:
            cmd += ["-vf", "crop=" + ":".join(map(str, args.crop))]
        image = subprocess.check_output(cmd + ["-f", "image2pipe", "-c:v", "png", "pipe:1"])
        text = ""
        if image:
            text = subprocess.check_output(
                ["tesseract", "stdin", "stdout", "-l", args.lang, "--psm", "6"],
                input=image).decode("utf-8").strip()
        if pending and text == pending["screen_text"]:
            pending["last_seen_s"] = t
            continue
        if pending:
            print(json.dumps(pending, ensure_ascii=False))
        pending = None
        if text:
            count += 1
            pending = dict(source="screen_ocr", first_seen_s=t, last_seen_s=t, screen_text=text)
    if pending:
        print(json.dumps(pending, ensure_ascii=False))
    print(f"SCREEN_OCR_ONLY: {count} runs, sampled every {args.step}s; not a speech transcript",
          file=sys.stderr)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("clip", type=Path)
    p.add_argument("--lang", required=True, help="Installed Tesseract language(s), e.g. chi_tra+eng")
    p.add_argument("--step", type=float, default=0.5)
    p.add_argument("--crop", type=int, nargs=4, metavar=("W", "H", "X", "Y"))
    try:
        ocr(p.parse_args())
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        sys.exit(f"OCR_ERROR: {exc}; partial output is not a complete screen-text record")
