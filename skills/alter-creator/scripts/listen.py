"""Inspect a local clip or transcribe one audio track to WebVTT, offline."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile


def stamp(seconds):
    seconds, ms = divmod(max(0, round(seconds * 1000)), 1000)
    hours, seconds = divmod(seconds, 3600)
    minutes, seconds = divmod(seconds, 60)
    return f"{hours:02}:{minutes:02}:{seconds:02}.{ms:03}"


def run(args):
    src = args.clip.resolve(strict=True)
    data = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_streams", "-show_format",
        "-of", "json", str(src)
    ]))
    streams = data["streams"]
    audio = [s for s in streams if s["codec_type"] == "audio"]
    if args.probe:
        print(json.dumps({
            "duration": data["format"].get("duration"),
            "tracks": [{"track": i, "stream": s["index"], "codec": s["codec_name"],
                        "language": s.get("tags", {}).get("language"),
                        "start": s.get("start_time")} for i, s in enumerate(audio)],
            "subtitle_streams": [s["index"] for s in streams if s["codec_type"] == "subtitle"],
        }, ensure_ascii=False))
        return 0
    if not audio:
        sys.exit("NO_AUDIO_TRACK: no speech can be verified from this file")
    if not 0 <= args.track < len(audio):
        sys.exit("TRACK_NOT_FOUND: choose a track from --probe")
    model = args.model_dir
    if not model or not all((model / n).is_file() for n in ("model.bin", "tokenizer.json")):
        sys.exit("LOCAL_MODEL_REQUIRED: provide a complete local model directory")
    os.environ["HF_HUB_OFFLINE"] = "1"
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        sys.exit("ASR_UNAVAILABLE: use a local faster-whisper environment")
    with tempfile.TemporaryDirectory() as tmp:
        wav = str(Path(tmp) / "track.wav")
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(src), "-map",
                        f"0:{audio[args.track]['index']}", "-ac", "1", "-ar", "16000",
                        "-c:a", "pcm_s16le", wav], check=True)
        engine = WhisperModel(str(model.resolve()), device="cpu", compute_type="int8",
                              local_files_only=True)
        segments, info = engine.transcribe(wav, language=args.language, vad_filter=True)
        cues = [(s.start, s.end, s.text.strip()) for s in segments if s.text.strip()]
    if not cues:
        sys.exit("NO_ASR_TEXT: not proof of silence or absence of speech")
    print("WEBVTT\n")
    for start, end, text in cues:
        safe = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        print(f"{stamp(start)} --> {stamp(end)}\n{safe}\n")
    print(f"LOCAL_ASR_UNREVIEWED: track={args.track} language={info.language} cues={len(cues)}",
          file=sys.stderr)
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("clip", type=Path)
    parser.add_argument("--probe", action="store_true")
    parser.add_argument("--model-dir", type=Path)
    parser.add_argument("--track", type=int, default=0)
    parser.add_argument("--language")
    try:
        sys.exit(run(parser.parse_args()))
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as exc:
        sys.exit(f"MEDIA_OR_ASR_ERROR: {exc}")
