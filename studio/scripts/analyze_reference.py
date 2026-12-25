#!/usr/bin/env python3
"""Deterministic reference video deconstructor for Alter Cut Studio + Alter Creator report."""

import argparse
from html import escape
import json
import math
import os
from pathlib import Path
import re
import struct
import subprocess
import sys

import cv2
import numpy as np


def run_probe(video_path: Path):
    raw = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_streams",
            "-show_format",
            "-of",
            "json",
            str(video_path),
        ],
        text=True,
    )
    info = json.loads(raw)
    v = next((s for s in info.get("streams", []) if s.get("codec_type") == "video"), None)
    if not v:
        raise ValueError("No video stream found")
    a = next((s for s in info.get("streams", []) if s.get("codec_type") == "audio"), None)
    dur = float(info.get("format", {}).get("duration") or v.get("duration") or 0)
    if not math.isfinite(dur) or dur <= 0.1:
        raise ValueError("Invalid video duration")
    w = int(v.get("width") or 540)
    h = int(v.get("height") or 960)
    r_fps = v.get("r_frame_rate", "30/1")
    num, _, den = r_fps.partition("/")
    fps = float(num) / max(1.0, float(den or 1)) if num else 30.0
    if h > w * 1.15:
        aspect = "tall"
    elif w > h * 1.15:
        aspect = "wide"
    else:
        aspect = "square"
    return {
        "width": w,
        "height": h,
        "duration": round(dur, 3),
        "fps": round(fps, 2),
        "hasAudio": a is not None,
        "aspect": aspect,
    }


def detect_cuts(video_path: Path, duration: float):
    # 1. FFmpeg scdet pass
    cuts = []
    proc = subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-v",
            "info",
            "-i",
            str(video_path),
            "-vf",
            "scdet=threshold=11",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
    )
    for line in proc.stderr.splitlines():
        m = re.search(r"lavfi\.scd\.time:\s*([0-9.]+)", line)
        if m:
            t = float(m.group(1))
            if 0.35 < t < duration - 0.35:
                cuts.append(t)

    # 2. OpenCV 5fps HSV histogram correlation + pixel delta pass (catches clean digital cuts)
    cap = cv2.VideoCapture(str(video_path))
    prev_hist = None
    prev_gray = None
    step_s = 0.2
    t_cur = 0.0
    while t_cur < duration - 0.2:
        cap.set(cv2.CAP_PROP_POS_MSEC, t_cur * 1000.0)
        ok, frame = cap.read()
        if not ok or frame is None:
            break
        small = cv2.resize(frame, (160, 160))
        gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [24, 16], [0, 180, 0, 256])
        cv2.normalize(hist, hist)
        if prev_hist is not None and t_cur > 0.35 and t_cur < duration - 0.35:
            corr = float(cv2.compareHist(prev_hist, hist, cv2.HISTCMP_CORREL))
            mad = float(np.mean(np.abs(gray.astype(np.float32) - prev_gray.astype(np.float32))))
            if corr < 0.72 or mad > 30.0:
                cuts.append(round(t_cur, 2))
        prev_hist = hist
        prev_gray = gray
        t_cur += step_s
    cap.release()

    # Merge nearby cuts within 0.45s
    cuts = sorted(set(round(c, 2) for c in cuts))
    merged = []
    for c in cuts:
        if not merged or c - merged[-1] >= 0.45:
            merged.append(c)

    if merged:
        pts = [0.0] + merged + [duration]
        return [(round(pts[i], 2), round(pts[i + 1], 2)) for i in range(len(pts) - 1)], "hard_cut", len(merged) + 1

    # Single continuous shot: still record rawCutCount = 1, optionally segment rhythm beats
    if duration > 3.6:
        n = max(2, min(5, int(round(duration / 2.4))))
        seg_dur = duration / n
        wins = [(round(i * seg_dur, 2), round((i + 1) * seg_dur, 2)) for i in range(n)]
        wins[-1] = (wins[-1][0], round(duration, 2))
        return wins, "rhythm_beat", 1
    return [(0.0, round(duration, 2))], "single_take", 1


def load_frame(cap: cv2.VideoCapture, t_sec: float):
    cap.set(cv2.CAP_PROP_POS_MSEC, max(0.0, t_sec) * 1000.0)
    ok, frame = cap.read()
    return frame if ok and frame is not None else None


def classify_motion(f_a, f_b):
    if f_a is None or f_b is None:
        return "still", 0.0
    ga = cv2.cvtColor(cv2.resize(f_a, (144, 144)), cv2.COLOR_BGR2GRAY)
    gb = cv2.cvtColor(cv2.resize(f_b, (144, 144)), cv2.COLOR_BGR2GRAY)
    flow = cv2.calcOpticalFlowFarneback(ga, gb, None, 0.5, 2, 11, 2, 5, 1.1, 0)
    h, w = ga.shape
    cx, cy = w / 2.0, h / 2.0
    yy, xx = np.mgrid[0:h, 0:w]
    dx = xx - cx
    dy = yy - cy
    norm = np.sqrt(dx * dx + dy * dy) + 1e-5
    radial = np.mean((flow[..., 0] * dx + flow[..., 1] * dy) / norm)
    mean_mag = float(np.mean(np.sqrt(flow[..., 0] ** 2 + flow[..., 1] ** 2)))
    mean_vx = float(np.mean(flow[..., 0]))
    if radial > 0.35:
        return "push", round(mean_mag, 2)
    if radial < -0.35:
        return "drift", round(mean_mag, 2)
    if abs(mean_vx) > 0.75 or mean_mag > 1.8:
        return "push", round(mean_mag, 2)
    return "still", round(mean_mag, 2)


def detect_transition(cap: cv2.VideoCapture, cut_t: float):
    f_pre = load_frame(cap, max(0.0, cut_t - 0.08))
    f_at = load_frame(cap, cut_t)
    f_post = load_frame(cap, cut_t + 0.08)
    if f_pre is None or f_at is None or f_post is None:
        return "cut"
    l_pre = float(np.mean(cv2.cvtColor(cv2.resize(f_pre, (96, 96)), cv2.COLOR_BGR2GRAY)))
    l_at = float(np.mean(cv2.cvtColor(cv2.resize(f_at, (96, 96)), cv2.COLOR_BGR2GRAY)))
    l_post = float(np.mean(cv2.cvtColor(cv2.resize(f_post, (96, 96)), cv2.COLOR_BGR2GRAY)))
    if l_at > max(l_pre, l_post) + 38 and l_at > 185:
        return "flash-cut"
    if l_at < min(l_pre, l_post) - 35 and l_at < 42:
        return "dip-black"
    mot, mag = classify_motion(f_pre, f_post)
    if mag > 4.2:
        return "whip-push"
    if mot == "push" and mag > 2.2:
        return "zoom-through"
    return "cut"


def analyze_shots_and_style(video_path: Path, out_dir: Path, meta: dict):
    duration = meta["duration"]
    intervals, seg_basis, raw_cuts = detect_cuts(video_path, duration)
    cap = cv2.VideoCapture(str(video_path))
    face_cascade = None
    if hasattr(cv2, "CascadeClassifier") and hasattr(cv2, "data"):
        face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")

    shots = []
    lums, sats, contrasts, warmths = [], [], [], []
    hook_energy = 0.0
    lower_y_samples = []
    lower_dark_box_votes = 0
    lower_light_votes = 0
    caption_windows = []

    for idx, (a, b) in enumerate(intervals, 1):
        dur = round(max(0.2, b - a), 2)
        mid = a + dur * 0.5
        f_start = load_frame(cap, a + min(0.18, dur * 0.2))
        f_mid = load_frame(cap, mid)
        f_end = load_frame(cap, max(a + 0.05, b - min(0.18, dur * 0.2)))

        frame_jpg = out_dir / f"shot-{idx:02d}.jpg"
        if f_mid is not None:
            fh, fw = f_mid.shape[:2]
            scale = min(1.0, 640.0 / max(1, fw))
            thumb = cv2.resize(f_mid, (max(2, int(fw * scale)), max(2, int(fh * scale))))
            cv2.imwrite(str(frame_jpg), thumb, [int(cv2.IMWRITE_JPEG_QUALITY), 86])

            # Color stats
            hsv = cv2.cvtColor(thumb, cv2.COLOR_BGR2HSV)
            lums.append(float(np.mean(hsv[..., 2])))
            sats.append(float(np.mean(hsv[..., 1])))
            contrasts.append(float(np.std(hsv[..., 2])))
            b_ch, g_ch, r_ch = cv2.split(thumb)
            warmths.append(float(np.mean(r_ch) - np.mean(b_ch)))

            # Role detection (person vs b-roll)
            gray = cv2.cvtColor(thumb, cv2.COLOR_BGR2GRAY)
            faces = face_cascade.detectMultiScale(gray, 1.15, 4, minSize=(28, 28)) if face_cascade is not None else []
            frame_area = max(1, gray.shape[0] * gray.shape[1])
            max_face_ratio = max([float(w * h) / frame_area for (_, _, w, h) in faces], default=0.0)
            if max_face_ratio >= 0.05:
                role, role_label = "person-closeup", "人物近景／口播"
            elif max_face_ratio >= 0.008:
                role, role_label = "person-medium", "人物中景／互動"
            else:
                edges = cv2.Canny(gray, 60, 160)
                ch, cw = edges.shape
                center_dens = float(np.mean(edges[ch // 4 : (3 * ch) // 4, cw // 4 : (3 * cw) // 4]))
                if center_dens > 14.0:
                    role, role_label = "detail-broll", "主體／產品特寫 B-Roll"
                else:
                    role, role_label = "scene-broll", "場景／氛圍空鏡"
        else:
            role, role_label = "scene-broll", "畫面片段"

        motion, flow_mag = classify_motion(f_start, f_end)
        trans_in = "cut" if idx == 1 else detect_transition(cap, a)

        shots.append(
            {
                "id": f"S{idx:02d}",
                "index": idx - 1,
                "start": a,
                "end": b,
                "duration": dur,
                "motion": motion,
                "flowMag": flow_mag,
                "transitionIn": trans_in,
                "role": role,
                "roleLabel": role_label,
                "frameFile": frame_jpg.name if frame_jpg.exists() else "",
            }
        )

    # Sample every 0.4s for opening hook & lower-third caption band
    t = 0.0
    cur_win = None
    while t < duration - 0.05:
        fr = load_frame(cap, t)
        if fr is not None:
            small = cv2.resize(fr, (240, 426) if meta["aspect"] == "tall" else (320, 180))
            gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
            sh, sw = gray.shape
            sobel_x = np.abs(cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3))
            if t <= 2.6:
                mid_band = sobel_x[int(sh * 0.16) : int(sh * 0.56), int(sw * 0.12) : int(sw * 0.88)]
                hook_energy = max(hook_energy, float(np.mean(mid_band > 48)))

            low_band = sobel_x[int(sh * 0.66) : int(sh * 0.93), int(sw * 0.08) : int(sw * 0.92)]
            low_gray = gray[int(sh * 0.66) : int(sh * 0.93), int(sw * 0.08) : int(sw * 0.92)]
            row_dens = np.mean(low_band > 55, axis=1)
            peak_rows = np.where(row_dens > 0.08)[0]
            if len(peak_rows) >= 4:
                med_row = int(np.median(peak_rows))
                y_pct = round(66.0 + (med_row / max(1, low_band.shape[0])) * 27.0)
                lower_y_samples.append(y_pct)
                # Inspect background behind peak rows to distinguish pill vs outline
                band_bg = float(np.median(low_gray[max(0, med_row - 4) : min(low_gray.shape[0], med_row + 5), :]))
                if band_bg < 72:
                    lower_dark_box_votes += 1
                else:
                    lower_light_votes += 1
                if cur_win is None:
                    cur_win = {"start": round(t, 2), "end": round(min(duration, t + 0.45), 2)}
                else:
                    cur_win["end"] = round(min(duration, t + 0.45), 2)
            else:
                if cur_win is not None:
                    if cur_win["end"] - cur_win["start"] >= 0.4:
                        caption_windows.append(cur_win)
                    cur_win = None
        t += 0.4
    if cur_win is not None and cur_win["end"] - cur_win["start"] >= 0.4:
        caption_windows.append(cur_win)

    cap.release()

    # Color mapping -> Alter Cut igFilters
    mean_lum = float(np.mean(lums)) if lums else 128.0
    mean_sat = float(np.mean(sats)) if sats else 90.0
    mean_con = float(np.mean(contrasts)) if contrasts else 50.0
    mean_warm = float(np.mean(warmths)) if warmths else 0.0

    if mean_sat < 36:
        filter_id, filter_label = "silver", "銀鹽黑白"
    elif mean_warm > 14:
        filter_id, filter_label = "amber", "暖金電影調"
    elif mean_warm < -12:
        filter_id, filter_label = "alpine", "冷調清冽"
    elif mean_con > 64 and mean_sat > 110:
        filter_id, filter_label = "vivid", "高反差鮮明"
    elif mean_lum < 98 and mean_con > 45:
        filter_id, filter_label = "deep-glow", "暗調微暈"
    elif mean_sat > 72:
        filter_id, filter_label = "film-stock", "底片質感"
    else:
        filter_id, filter_label = "none", "原色自然"

    cap_y = int(round(float(np.median(lower_y_samples)))) if lower_y_samples else 84
    cap_y = max(70, min(90, cap_y))
    if lower_dark_box_votes >= lower_light_votes and lower_dark_box_votes > 0:
        cap_style = "karaoke"
        cap_style_label = "深底高亮重點字幕"
    elif lower_light_votes > 0:
        cap_style = "outline"
        cap_style_label = "描邊無底框字幕"
    else:
        cap_style = "pill"
        cap_style_label = "膠囊底框字幕"

    return (
        shots,
        seg_basis,
        raw_cuts,
        {
            "filterId": filter_id,
            "filterLabel": filter_label,
            "meanLum": round(mean_lum, 1),
            "meanSat": round(mean_sat, 1),
            "meanWarmth": round(mean_warm, 1),
        },
        {
            "hasOpeningHookTitle": hook_energy > 0.075,
            "hasLowerCaptions": len(caption_windows) > 0,
            "yPct": cap_y,
            "style": cap_style,
            "styleLabel": cap_style_label,
            "windows": caption_windows[:16],
        },
    )


def analyze_audio(video_path: Path, meta: dict, shots: list):
    dur = meta["duration"]
    if not meta["hasAudio"]:
        return {
            "hasAudio": False,
            "speechSegments": [],
            "beatMarkers": [round(s["start"], 2) for s in shots[1:]],
            "sfxRecommendations": [
                {"at": s["start"], "kind": "whoosh" if s["transitionIn"] != "cut" else "pop", "reason": "鏡頭切換點"}
                for s in shots[1:6]
            ],
        }

    sil_proc = subprocess.run(
        ["ffmpeg", "-nostdin", "-i", str(video_path), "-af", "silencedetect=noise=-30dB:d=0.28", "-f", "null", "-"],
        capture_output=True,
        text=True,
    )
    silences = []
    pending = None
    for line in sil_proc.stderr.splitlines():
        ms = re.search(r"silence_start:\s*([0-9.]+)", line)
        me = re.search(r"silence_end:\s*([0-9.]+)", line)
        if ms:
            pending = float(ms.group(1))
        if me:
            s_t = pending if pending is not None else 0.0
            e_t = float(me.group(1))
            if e_t > s_t:
                silences.append((round(s_t, 2), round(e_t, 2)))
            pending = None

    speech = []
    cur = 0.0
    for s_t, e_t in silences:
        if s_t - cur >= 0.35:
            speech.append({"start": round(cur, 2), "end": round(min(dur, s_t + 0.05), 2)})
        cur = max(cur, e_t - 0.05)
    if dur - cur >= 0.35:
        speech.append({"start": round(cur, 2), "end": round(dur, 2)})

    # Energy onset peaks for beat markers
    pcm = subprocess.check_output(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", str(video_path), "-ac", "1", "-ar", "2000", "-f", "s16le", "-"]
    )
    n_samples = len(pcm) // 2
    beats = []
    if n_samples > 200:
        arr = np.frombuffer(pcm[: n_samples * 2], dtype=np.int16).astype(np.float32) / 32768.0
        win = 200  # 0.1s per bucket
        buckets = [float(np.sqrt(np.mean(arr[i : i + win] ** 2))) for i in range(0, len(arr) - win, win)]
        if buckets:
            mean_e = max(0.02, float(np.mean(buckets)))
            for i in range(1, len(buckets) - 1):
                if buckets[i] >= mean_e * 1.28 and buckets[i] >= buckets[i - 1] and buckets[i] >= buckets[i + 1]:
                    t_s = round(i * 0.1, 2)
                    if 0.25 <= t_s <= dur - 0.15 and (not beats or t_s - beats[-1] >= 0.45):
                        beats.append(t_s)

    if len(beats) < 2:
        beats = [round(s["start"], 2) for s in shots[1:]] or [round(dur * 0.33, 2), round(dur * 0.66, 2)]

    sfx_recs = [{"at": 0.12, "kind": "pop", "reason": "開場標題彈出"}]
    for s in shots[1:]:
        if len(sfx_recs) >= 8:
            break
        k = "impact" if s["transitionIn"] == "flash-cut" else "whoosh"
        sfx_recs.append({"at": s["start"], "kind": k, "reason": f"{s['id']} 轉場銜接"})

    return {
        "hasAudio": True,
        "speechSegments": speech,
        "beatMarkers": beats[:24],
        "sfxRecommendations": sfx_recs,
    }


def transcribe_dialogue(video_path: Path, meta: dict, asr_python: str = "", asr_model: str = "", asr_language: str = ""):
    if not meta.get("hasAudio"):
        return {
            "status": "no-audio",
            "language": "",
            "model": "",
            "fullText": "",
            "segments": [],
            "note": "原片沒有音軌。",
        }
    if not asr_python or not Path(asr_python).is_file():
        return {
            "status": "not-installed",
            "language": "",
            "model": "",
            "fullText": "",
            "segments": [],
            "note": "本機對白辨識模型（faster-whisper）尚未安裝，可按「一鍵準備對白辨識模型」啟用。",
        }

    import tempfile

    model_arg = asr_model.strip() if asr_model else "small"
    dur = float(meta["duration"])
    with tempfile.TemporaryDirectory(prefix="alter-asr-") as td:
        wav_path = Path(td) / "audio16k.wav"
        subprocess.run(
            ["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(video_path), "-vn", "-ac", "1", "-ar", "16000", str(wav_path)],
            check=True,
        )
        py_code = """
import json, os, sys, wave
import numpy as np
from faster_whisper import WhisperModel

wav_path, model_arg, lang = sys.argv[1], sys.argv[2], sys.argv[3]
with wave.open(wav_path, "rb") as wf:
    pcm = wf.readframes(wf.getnframes())
audio = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
local_only = os.path.isdir(model_arg)
model = WhisperModel(model_arg, device="cpu", compute_type="int8", local_files_only=local_only)
kw = {"beam_size": 3, "vad_filter": True}
if lang:
    kw["language"] = lang
segs_iter, info = model.transcribe(audio, **kw)
segs = [{"start": round(float(s.start), 2), "end": round(float(s.end), 2), "text": s.text.strip()} for s in segs_iter if s.text and s.text.strip()]
if not segs:
    kw["vad_filter"] = False
    segs_iter, info = model.transcribe(audio, **kw)
    segs = [{"start": round(float(s.start), 2), "end": round(float(s.end), 2), "text": s.text.strip()} for s in segs_iter if s.text and s.text.strip()]
print(json.dumps({"language": getattr(info, "language", "") or "", "segments": segs}, ensure_ascii=False))
"""
        try:
            proc = subprocess.run(
                [asr_python, "-c", py_code, str(wav_path), model_arg, asr_language or ""],
                capture_output=True,
                text=True,
                timeout=180,
                check=True,
            )
            res = json.loads(proc.stdout.strip().splitlines()[-1])
        except Exception as exc:
            return {
                "status": "error",
                "language": "",
                "model": Path(model_arg).name if os.path.isdir(model_arg) else model_arg,
                "fullText": "",
                "segments": [],
                "note": f"對白辨識執行失敗：{exc}",
            }

    cleaned = []
    last_end = 0.0
    for seg in res.get("segments", []):
        txt = str(seg.get("text") or "").strip()
        if not txt:
            continue
        st = max(last_end, min(dur - 0.05, float(seg.get("start") or 0.0)))
        en = max(st + 0.05, min(dur, float(seg.get("end") or st + 0.4)))
        if en > st and st < dur:
            cleaned.append({"start": round(st, 2), "end": round(en, 2), "text": txt})
            last_end = st

    model_label = "large-v3-turbo" if "large-v3-turbo" in model_arg else ("small" if "small" in model_arg else ("tiny" if "tiny" in model_arg else Path(model_arg).name))
    full_text = "\n".join(s["text"] for s in cleaned)
    if not cleaned:
        return {
            "status": "no-speech",
            "language": res.get("language", ""),
            "model": model_label,
            "fullText": "",
            "segments": [],
            "note": f"已完成離線轉寫（{model_label}），但未偵測到清晰人聲對白（可能為純音樂／環境聲）。",
        }
    return {
        "status": "transcribed",
        "language": res.get("language", ""),
        "model": model_label,
        "fullText": full_text,
        "segments": cleaned,
        "note": f"已透過本機離線模型（{model_label}）辨識出 {len(cleaned)} 句對白（語言：{res.get('language') or '自動'}）。",
    }


def write_alter_creator_report(
    video_path: Path,
    out_dir: Path,
    title: str,
    meta: dict,
    shots: list,
    seg_basis: str,
    raw_cuts: int,
    color_prof: dict,
    cap_prof: dict,
    audio_prof: dict,
    dialogue_prof: dict,
    alter_creator_dir: str,
):
    motion_zh = {"still": "定鏡穩拍", "push": "推進／動態推鏡", "drift": "緩慢拉遠／漂移", "pan": "橫移運鏡"}
    trans_zh = {
        "cut": "乾淨硬切",
        "flash-cut": "閃白過場",
        "dip-black": "黑場轉暗銜接",
        "whip-push": "高速推甩轉場",
        "zoom-through": "縮放穿鏡轉場",
        "cross-fade": "柔順疊化",
    }

    events = []
    for i, s in enumerate(shots):
        mid = round(min(meta["duration"] - 0.04, max(s["start"] + 0.02, (s["start"] + s["end"]) * 0.5)), 2)
        end_v = meta["duration"] if i == len(shots) - 1 else s["end"]
        if end_v <= s["start"]:
            end_v = round(s["start"] + 0.05, 2)
        if mid >= end_v:
            mid = s["start"]
        chap = "開場鉤子" if i == 0 else ("收尾呼籲" if i == len(shots) - 1 and len(shots) >= 3 else "中段推進")
        events.append(
            {
                "chapter": chap,
                "start": float(s["start"]),
                "end": float(end_v),
                "frames": [float(mid)],
                "title": f"{s['id']} · {s['roleLabel']}（{s['duration']:.1f}s）",
                "composition": f"{s['roleLabel']} · 整體色調偏向「{color_prof['filterLabel']}」（亮度 {color_prof['meanLum']}）",
                "motion": f"{motion_zh.get(s['motion'], s['motion'])}（光流強度 {s['flowMag']}）",
                "edit": "開場直接切入" if i == 0 else f"承接上一鏡：{trans_zh.get(s['transitionIn'], s['transitionIn'])}",
                "screen": (
                    "偵測到開場吸睛標題／圖卡區＋下端字幕帶"
                    if i == 0 and cap_prof["hasOpeningHookTitle"]
                    else (f"下端約 {cap_prof['yPct']}% 位置字幕（{cap_prof['styleLabel']}）" if cap_prof["hasLowerCaptions"] else "暫未偵測到明顯固定字幕條")
                ),
                "sound": "配樂／人聲節拍點" if audio_prof["hasAudio"] else "無原片音軌（建議補上卡點轉場音效）",
                "purpose": "首 2–3 秒建立視覺焦點並抓緊節奏" if i == 0 else "維持畫面節奏切換與視覺推進",
            }
        )

    if dialogue_prof.get("status") == "transcribed" and dialogue_prof.get("segments"):
        speech_cues = [
            {
                "start": float(seg["start"]),
                "end": float(min(meta["duration"], seg["end"])),
                "role": "對白",
                "who": "原片聲音",
                "text": seg["text"],
                "basis": f"本機離線 faster-whisper ({dialogue_prof.get('model') or 'whisper'}) 逐字辨識",
            }
            for seg in dialogue_prof["segments"]
            if seg["end"] > seg["start"] and seg["text"].strip()
        ]
        transcript_status = dialogue_prof.get("note") or f"已離線轉寫 {len(speech_cues)} 句對白。"
        transcript_cov = f"已完成離線對白逐字轉寫（{dialogue_prof.get('model') or 'faster-whisper'}，共 {len(speech_cues)} 句）。"
    elif dialogue_prof.get("status") == "no-speech":
        speech_cues = []
        transcript_status = dialogue_prof.get("note") or "已完成離線語音檢查，未偵測到清晰對白。"
        transcript_cov = transcript_status
    else:
        speech_cues = [
            {
                "start": float(seg["start"]),
                "end": float(min(meta["duration"], seg["end"])),
                "role": "不明",
                "who": "音軌活動段落",
                "text": f"語音／能量活動片段 {idx:02d}（尚未執行本機離線逐字辨識）",
                "basis": "ffmpeg silencedetect 能量區間量測",
            }
            for idx, seg in enumerate(audio_prof["speechSegments"], 1)
        ]
        transcript_status = (
            f"已量測到 {len(speech_cues)} 段明顯發聲區間（ffmpeg silencedetect）；目前環境未啟用離線粵語／中文 ASR，請於工作台一鍵準備對白模型或自行填字。"
            if speech_cues
            else "原片無明顯語音或無音軌；可用音樂節拍點同步切鏡與音效。"
        )
        transcript_cov = "未安裝本機離線語音轉寫模型，因此只列音軌活動時間段而絕不猜測逐字台詞。"

    basis_note = (
        f"透過 ffmpeg 場景切換 + OpenCV 光流與人臉檢測量測，偵測到 {raw_cuts} 個原始鏡頭切換。"
        if seg_basis == "hard_cut"
        else f"原片為連續單鏡（共 {meta['duration']:.1f}s），系統按節拍拆成 {len(shots)} 個節奏段。"
    )
    ledger = {
        "title": f"{title} · 影片解構報告",
        "coverage": f"已實測完整 {meta['duration']:.2f} 秒（{meta['width']}×{meta['height']} · {meta['fps']}fps）。{basis_note}{transcript_cov}",
        "summary": f"全片 {meta['duration']:.1f} 秒共分 {len(shots)} 段（平均 {meta['duration'] / max(1, len(shots)):.1f} 秒／段），色調偏向「{color_prof['filterLabel']}」，建議使用「{cap_prof['styleLabel']}」於下方 {cap_prof['yPct']}%。",
        "notes": [
            f"畫面比例：{meta['aspect']}（{meta['width']}×{meta['height']}）",
            f"鏡頭平均節奏：{meta['duration'] / max(1, len(shots)):.2f} 秒／段",
            f"建議字幕樣式：{cap_prof['styleLabel']}（Y={cap_prof['yPct']}%）",
        ],
        "duration": float(meta["duration"]),
        "events": events,
        "speech": speech_cues,
        "transcript_status": transcript_status,
        "single_speaker": True,
        "writing": [
            ("開場 3 秒留人結構", "前段以高存在感主體＋標題卡建立問題或預期，再快速切入細節畫面。"),
            ("節奏呼吸感", f"平均每 {meta['duration'] / max(1, len(shots)):.1f} 秒切換景別或運鏡，配合輕量轉場與卡點音效避免單調。"),
        ],
        "invariant": "保留「開場標題抓焦點 → 景別推拉交替 → 底部重點字幕 → 卡點轉場音效」的節奏骨架；鏡頭本身可替換為你自己的產品、手部操作或口播畫面。",
        "extensions": [
            {
                "name": "同節奏產品開箱／實測版",
                "keep": "保留每一段的秒數、推拉運鏡與卡點氣流聲。",
                "vary": "將人物講解替換成手部特寫或產品開箱畫面，字幕標出 3 個賣點。",
                "episode": "拍 2 段主體特寫 + 1 段操作中景即可一鍵仿剪成型。",
            },
            {
                "name": "口播單鏡智慧分鏡版",
                "keep": "保留開場標題卡、卡拉 OK 高亮字幕與段落推進感。",
                "vary": "只用一條直拍口播片，交由 Alter Cut 自動切成多段並交替 1.0× / 1.14× 特寫。",
                "episode": "錄一段 8–15 秒口播，匯入後按「一鍵跟參考片剪出初版」。",
            },
        ],
    }

    report_path = out_dir / "report.html"
    ac_dir = Path(alter_creator_dir) if alter_creator_dir else None
    if ac_dir and (ac_dir / "scripts" / "storyboard.py").is_file() and (ac_dir / "assets" / "ReportSansTC.woff2").is_file():
        sys.path.insert(0, str(ac_dir / "scripts"))
        import storyboard  # type: ignore

        html_out = storyboard.build(video_path, ledger)
        report_path.write_text(html_out, encoding="utf-8")
        return True

    # Self-contained clean white + purple fallback if alter-creator assets aren't present
    row_items = []
    for s in shots:
        img_tag = ""
        if s["frameFile"]:
            img_tag = f'<img src="/api/reference/frame/{escape(out_dir.name)}/{escape(s["frameFile"])}" style="width:120px;border-radius:8px">'
        row_items.append(
            f"<tr><td><b>{escape(s['id'])}</b><br>{s['start']:.2f}s – {s['end']:.2f}s</td>"
            f"<td>{img_tag}</td>"
            f"<td><b>{escape(s['roleLabel'])}</b><br>{escape(motion_zh.get(s['motion'], s['motion']))} · {escape(trans_zh.get(s['transitionIn'], s['transitionIn']))}</td></tr>"
        )
    rows_html = "".join(row_items)
    report_path.write_text(
        f"<!doctype html><html lang='zh-Hant'><meta charset='utf-8'><title>{escape(ledger['title'])}</title>"
        f"<body style='font-family:sans-serif;max-width:920px;margin:28px auto;padding:0 20px;color:#111827;background:#fff;'>"
        f"<h1 style='color:#4f46e5'>{escape(ledger['title'])}</h1><p>{escape(ledger['summary'])}</p>"
        f"<p style='color:#4b5563;font-size:13px'>{escape(ledger['coverage'])}</p>"
        f"<table border='1' cellpadding='10' cellspacing='0' style='width:100%;border-collapse:collapse;border-color:#e5e7eb'>"
        f"<thead><tr><th>時碼</th><th>原幀</th><th>鏡頭與剪法</th></tr></thead><tbody>{rows_html}</tbody></table></body></html>",
        encoding="utf-8",
    )
    return False


def build_beginner_summary(meta, shots, trans_list, color_prof, cap_prof, audio_prof, dialogue_prof):
    avg_dur = round(meta["duration"] / max(1, len(shots)), 2)
    summary = [
        f"節奏與鏡頭：{meta['duration']:.1f} 秒共 {len(shots)} 段（平均 {avg_dur} 秒換一次畫面，{'偏快節奏' if avg_dur <= 2.3 else '穩健敘事節奏'}）",
        f"運鏡與轉場：主要運鏡「{shots[0]['roleLabel']}」搭配「{'、'.join(sorted(set(trans_list))) if trans_list else '乾淨硬切'}」",
        f"色調與氣氛：偏向「{color_prof['filterLabel']}」（可在 Alter Cut 一鍵套用濾鏡 `{color_prof['filterId']}`）",
        f"文字與字幕：{'片頭有搶眼標題卡，' if cap_prof['hasOpeningHookTitle'] else ''}字幕位於畫面下方 {cap_prof['yPct']}%（{cap_prof['styleLabel']}）",
        f"聲音與卡點：{'偵測到 ' + str(len(audio_prof['beatMarkers'])) + ' 個節拍重音' if audio_prof['hasAudio'] else '原片無音軌'}，AI 會自動於轉場處補上氣流／重音音效",
    ]
    if dialogue_prof.get("status") == "transcribed":
        summary.append(f"對白逐字稿：已轉寫 {len(dialogue_prof.get('segments', []))} 句實片對白（{dialogue_prof.get('model') or 'whisper'}）")
    elif dialogue_prof.get("status") == "not-installed":
        summary.append("對白逐字稿：未安裝本機對白辨識模型，可於上方一鍵準備並補跑對白")
    return summary


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--title", default="參考影片")
    ap.add_argument("--alter-creator-dir", default="")
    ap.add_argument("--asr-python", default="")
    ap.add_argument("--asr-model", default="")
    ap.add_argument("--asr-language", default="")
    ap.add_argument("--retranscribe", action="store_true")
    args = ap.parse_args()

    video_path = Path(args.video).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    analysis_path = out_dir / "analysis.json"

    if args.retranscribe and analysis_path.is_file():
        existing = json.loads(analysis_path.read_text(encoding="utf-8"))
        meta = existing["meta"]
        shots = existing["shots"]
        seg_basis = existing.get("segmentBasis", "hard_cut")
        raw_cuts = int(existing.get("rawCutCount", len(shots) - 1))
        color_prof = existing["colorProfile"]
        cap_prof = existing["captionProfile"]
        audio_prof = existing["audioProfile"]
        dialogue_prof = transcribe_dialogue(video_path, meta, args.asr_python, args.asr_model, args.asr_language)
        used_ac = write_alter_creator_report(
            video_path, out_dir, existing.get("title") or args.title, meta, shots, seg_basis, raw_cuts, color_prof, cap_prof, audio_prof, dialogue_prof, args.alter_creator_dir
        )
        trans_list = [s["transitionIn"] for s in shots[1:] if s["transitionIn"] != "cut"]
        existing["dialogueProfile"] = dialogue_prof
        existing["beginnerSummary"] = build_beginner_summary(meta, shots, trans_list, color_prof, cap_prof, audio_prof, dialogue_prof)
        existing["usedAlterCreatorReport"] = used_ac
        analysis_path.write_text(json.dumps(existing, ensure_ascii=False, indent=2), encoding="utf-8")
        print(json.dumps({"ok": True, "analysisPath": str(analysis_path), "dialogueStatus": dialogue_prof.get("status"), "segments": len(dialogue_prof.get("segments", []))}, ensure_ascii=False))
        return

    meta = run_probe(video_path)
    shots, seg_basis, raw_cuts, color_prof, cap_prof = analyze_shots_and_style(video_path, out_dir, meta)
    audio_prof = analyze_audio(video_path, meta, shots)
    dialogue_prof = transcribe_dialogue(video_path, meta, args.asr_python, args.asr_model, args.asr_language)
    used_ac = write_alter_creator_report(
        video_path, out_dir, args.title, meta, shots, seg_basis, raw_cuts, color_prof, cap_prof, audio_prof, dialogue_prof, args.alter_creator_dir
    )

    trans_list = [s["transitionIn"] for s in shots[1:] if s["transitionIn"] != "cut"]
    beginner_summary = build_beginner_summary(meta, shots, trans_list, color_prof, cap_prof, audio_prof, dialogue_prof)

    analysis = {
        "schema": "alter.reference/1",
        "id": out_dir.name,
        "title": args.title,
        "meta": meta,
        "segmentBasis": seg_basis,
        "rawCutCount": raw_cuts,
        "shots": shots,
        "colorProfile": color_prof,
        "captionProfile": cap_prof,
        "audioProfile": audio_prof,
        "dialogueProfile": dialogue_prof,
        "beginnerSummary": beginner_summary,
        "usedAlterCreatorReport": used_ac,
    }
    analysis_path.write_text(json.dumps(analysis, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"ok": True, "analysisPath": str(analysis_path), "shots": len(shots), "dialogueStatus": dialogue_prof.get("status")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
