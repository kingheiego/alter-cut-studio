#!/usr/bin/env python3
"""Local append-only video versions. Records evidence; does not perform aesthetic QA."""
import argparse
import contextlib
import datetime
import fcntl
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path

REQUIRED = {
    "engine-check", "visual-reviewed", "temporal-reviewed",
    "audio-reviewed", "full-decode", "independent-review",
}
CORE = ("video-shotcraft", "huashu-art-motion")


def timestamp():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def within(root, path):
    result = (root / path).resolve()
    require(result.is_relative_to(root), "路徑必須留在目前工程內")
    return result


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def file_record(root, path):
    p = within(root, path)
    require(p.is_file() and p.stat().st_size > 0, f"檔案缺失或空白：{p.name}")
    return {"path": p.relative_to(root).as_posix(), "sha256": digest(p),
            "bytes": p.stat().st_size}


def check_files(root, record):
    for item in record["files"]:
        actual = file_record(root, item["path"])
        require(actual == item, f"已登記內容被改動：{item['path']}；請建立新版本")


def read_state(log):
    state = {"versions": {}, "accepted": None, "recipes": []}
    if log.exists():
        for line in log.read_text().splitlines():
            event = json.loads(line)
            action = event["action"]
            if action == "new":
                state["versions"][event["id"]] = event
            elif action == "register":
                state["versions"][event["id"]]["registered"] = event
            elif action == "decide":
                if event["choice"] == "accept":
                    state["accepted"] = event["id"]
                elif event["choice"] == "reject" and state["accepted"] == event["id"]:
                    state["accepted"] = None
            elif action == "freeze":
                state["recipes"].append(event)
    return state


def append(log, event):
    event["at"] = timestamp()
    with log.open("a", encoding="utf-8") as stream:
        stream.write(json.dumps(event, ensure_ascii=False, sort_keys=True) + "\n")
        stream.flush()
        import os
        os.fsync(stream.fileno())


@contextlib.contextmanager
def locked(root):
    work = within(root, ".video-production")
    work.mkdir(exist_ok=True)
    lock = within(root, ".video-production/.lock")
    with lock.open("a") as stream:
        fcntl.flock(stream, fcntl.LOCK_EX)
        yield work, within(root, ".video-production/events.jsonl")


def probe(video):
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "stream=codec_type,width,height,r_frame_rate:format=duration",
         "-of", "json", str(video)], capture_output=True, text=True, check=True,
    )
    data = json.loads(result.stdout)
    picture = next((s for s in data["streams"] if s["codec_type"] == "video"), None)
    require(picture is not None, "成品沒有影片串流")
    duration = float(data["format"]["duration"])
    require(duration > 0, "成品長度無效")
    return {"width": picture["width"], "height": picture["height"],
            "fps": picture["r_frame_rate"], "duration_s": duration,
            "has_audio": any(s["codec_type"] == "audio" for s in data["streams"])}


def assess_qa(root, version_dir, qa_path, media):
    qa = json.loads(qa_path.read_text())
    require(isinstance(qa, dict), "QA 必須是物件")
    uses = qa.get("skill_use", {})
    require(isinstance(uses, dict), "skill_use 必須是物件")
    core_ok = all(
        isinstance(uses.get(k), dict)
        and isinstance(uses[k].get("reference"), str) and uses[k]["reference"].strip()
        and isinstance(uses[k].get("application"), str) and uses[k]["application"].strip()
        for k in CORE
    )
    entries = qa.get("checks", [])
    require(isinstance(entries, list), "checks 必須是陣列")
    checks, evidence = {}, []
    for entry in entries:
        require(isinstance(entry, dict), "每項檢查必須是物件")
        ident = entry.get("id")
        require(isinstance(ident, str) and ident not in checks, "檢查 id 缺失或重複")
        status = entry.get("status")
        require(status in ("pass", "fail", "unknown", "not_applicable"), "未知檢查狀態")
        if status == "pass":
            require(isinstance(entry.get("evidence"), str), "通過的檢查須有證據檔")
            ep = within(version_dir, entry["evidence"])
            evidence.append(file_record(root, ep))
        if status == "not_applicable":
            require(ident == "audio-reviewed" and not media["has_audio"]
                    and isinstance(entry.get("reason"), str) and entry["reason"].strip(),
                    "只有確實無聲片可以免聲音檢查，且須有原因")
        checks[ident] = status
    passed = lambda ident: checks.get(ident) == "pass" or (
        ident == "audio-reviewed" and checks.get(ident) == "not_applicable")
    missing = sorted(ident for ident in REQUIRED if not passed(ident))
    if not core_ok:
        missing.append("two-core-skill-use")
    return "verified" if not missing else "candidate", missing, evidence


def run(args):
    root = Path(args.project).resolve()
    require(root.is_dir(), "工程目錄不存在")
    with locked(root) as (work, log):
        state = read_state(log)
        versions = state["versions"]
        if args.command == "new":
            if args.parent:
                require(args.parent in versions, "父版本不存在")
            numbers = [int(p.name[1:]) for p in within(root, ".video-production/versions").glob("v*")
                       if re.fullmatch(r"v\d{3,}", p.name)]
            ident = f"v{max(numbers, default=0) + 1:03d}"
            directory = within(root, f".video-production/versions/{ident}")
            directory.mkdir(parents=True, exist_ok=False)
            (directory / "source").mkdir()
            (directory / "output").mkdir()
            event = {"action": "new", "id": ident, "parent": args.parent,
                     "reason": args.reason}
            append(log, event)
            return {"version": ident, "directory": str(directory), "parent": args.parent}

        if args.command == "list":
            output = []
            for ident, data in versions.items():
                record = data.get("registered")
                if record:
                    check_files(root, record)
                output.append({"version": ident, "parent": data["parent"],
                               "reason": data["reason"], "accepted": ident == state["accepted"],
                               "quality": record["quality"] if record else "unregistered",
                               "video": record["video"] if record else None})
            return {"versions": output, "accepted": state["accepted"], "recipes": state["recipes"]}

        require(args.version in versions, "版本不存在")
        data = versions[args.version]
        directory = within(root, f".video-production/versions/{args.version}")
        if args.command == "register":
            require("registered" not in data, "版本已登記；修訂請建立新版本")
            video = within(root, args.video)
            qa = within(root, args.qa)
            require(video.is_relative_to(directory) and qa.is_relative_to(directory),
                    "影片與 QA 必須放在本版本目錄")
            files = [file_record(root, video), file_record(root, qa)]
            media = probe(video)
            quality, missing, evidence = assess_qa(root, directory, qa, media)
            for source in args.source:
                sp = within(root, source)
                require(sp.is_relative_to(directory / "source"), "source 應放在本版本 source/")
                files.append(file_record(root, sp))
            files.extend(evidence)
            unique = {f["path"]: f for f in files}
            event = {"action": "register", "id": args.version, "quality": quality,
                     "missing_checks": missing, "media": media,
                     "video": video.relative_to(root).as_posix(), "files": list(unique.values())}
            append(log, event)
            return event

        require("registered" in data, "先登記成片再做選擇／凍結")
        record = data["registered"]
        check_files(root, record)
        if args.command == "decide":
            require(args.human_quote.strip(), "須記錄真人選擇原話")
            event = {"action": "decide", "id": args.version, "choice": args.choice,
                     "human_quote": args.human_quote, "note": args.note}
            append(log, event)
            return event

        require(state["accepted"] == args.version, "只能凍結目前 Owner 接受版")
        require(record["quality"] == "verified", "必要驗收未完成，不可凍結")
        require(re.fullmatch(r"[a-z0-9][a-z0-9-]{0,63}", args.name), "配方名稱只用小寫字母數字連字號")
        recipes = within(root, ".video-production/recipes")
        nums = [int(p.name.rsplit("@r", 1)[1]) for p in recipes.glob(args.name + "@r*")
                if re.fullmatch(re.escape(args.name) + r"@r\d{3,}", p.name)]
        name = f"{args.name}@r{max(nums, default=0) + 1:03d}"
        destination = within(root, f".video-production/recipes/{name}")
        destination.mkdir(parents=True, exist_ok=False)
        snapshots = []
        for item in record["files"]:
            target = destination / "files" / item["path"]
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(within(root, item["path"]), target)
            require(digest(target) == item["sha256"], "凍結副本雜湊不符")
            snapshots.append({**item, "snapshot": target.relative_to(destination).as_posix()})
        frozen = {"version": args.version, "parent": data["parent"], "reason": data["reason"],
                  "registered": record, "files": snapshots, "name": name, "at": timestamp()}
        (destination / "recipe.json").write_text(
            json.dumps(frozen, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        event = {"action": "freeze", "id": args.version, "recipe": name,
                 "path": destination.relative_to(root).as_posix(),
                 "manifest_sha256": digest(destination / "recipe.json")}
        append(log, event)
        return event


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("new", "register", "list", "decide", "freeze"):
        p = commands.add_parser(name)
        p.add_argument("--project", required=True)
        if name != "list" and name != "new":
            p.add_argument("--version", required=True)
        if name == "new":
            p.add_argument("--parent")
            p.add_argument("--reason", required=True)
        elif name == "register":
            p.add_argument("--video", required=True)
            p.add_argument("--qa", required=True)
            p.add_argument("--source", action="append", required=True)
        elif name == "decide":
            p.add_argument("--choice", choices=["accept", "equal", "reject", "defer", "mix"], required=True)
            p.add_argument("--human-quote", required=True)
            p.add_argument("--note", default="")
        elif name == "freeze":
            p.add_argument("--name", required=True)
    try:
        print(json.dumps(run(parser.parse_args()), ensure_ascii=False, indent=2))
    except (ValueError, OSError, json.JSONDecodeError, subprocess.SubprocessError) as exc:
        parser.exit(1, f"未完成：{exc}\n")


if __name__ == "__main__":
    main()
