"""Behavior checks use synthetic media in an isolated temporary project."""
import concurrent.futures
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("versions.py")
CHECKS = ["engine-check", "visual-reviewed", "temporal-reviewed", "full-decode", "independent-review"]


class VersionsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.workspace = tempfile.TemporaryDirectory(prefix="video-production-tests-")
        cls.base = Path(cls.workspace.name)
        cls.media = cls.base / "synthetic.mp4"
        subprocess.run(
            ["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=white:s=320x240:r=24:d=1",
             "-c:v", "mpeg4", "-pix_fmt", "yuv420p", str(cls.media)], check=True)

    @classmethod
    def tearDownClass(cls):
        cls.workspace.cleanup()

    def setUp(self):
        self.project = Path(tempfile.mkdtemp(dir=self.base))

    def call(self, *args, ok=True):
        p = subprocess.run([sys.executable, str(SCRIPT), *args, "--project", str(self.project)],
                           text=True, capture_output=True)
        if ok:
            self.assertEqual(p.returncode, 0, p.stderr)
            return json.loads(p.stdout)
        self.assertNotEqual(p.returncode, 0, p.stdout)
        return p.stderr

    def make_version(self, verified=True):
        version = self.call("new", "--reason", "Synthetic test")["version"]
        d = self.project / ".video-production/versions" / version
        (d / "output/film.mp4").write_bytes(self.media.read_bytes())
        (d / "source/design.md").write_text("Synthetic fixture, no real review claims.")
        (d / "qa").mkdir()
        (d / "qa/evidence.txt").write_text("Simulated receipts for tool behavior tests only.")
        qa = {
            "skill_use": {k: {"reference": "fixture", "application": "test only"}
                          for k in ("video-shotcraft", "huashu-art-motion")},
            "checks": [{"id": k, "status": "pass", "evidence": "qa/evidence.txt"} for k in CHECKS]
                      + [{"id": "audio-reviewed", "status": "not_applicable", "reason": "Silent fixture"}],
        }
        if not verified:
            qa["checks"][1]["status"] = "unknown"
        (d / "qa.json").write_text(json.dumps(qa))
        return version, d

    def register(self, version, d, ok=True):
        return self.call("register", "--version", version, "--video", str(d / "output/film.mp4"),
                         "--qa", str(d / "qa.json"), "--source", str(d / "source/design.md"), ok=ok)

    def test_revision_does_not_replace_accepted(self):
        v, d = self.make_version()
        self.register(v, d)
        self.call("decide", "--version", v, "--choice", "accept", "--human-quote", "Synthetic test choice")
        new = self.call("new", "--parent", v, "--reason", "Only change opening")
        state = self.call("list")
        self.assertEqual(state["accepted"], v)
        self.assertEqual(new["parent"], v)
        self.assertEqual(len(state["versions"]), 2)

    def test_incomplete_qa_cannot_freeze(self):
        v, d = self.make_version(verified=False)
        self.assertEqual(self.register(v, d)["quality"], "candidate")
        self.call("decide", "--version", v, "--choice", "accept", "--human-quote", "Synthetic choice")
        self.call("freeze", "--version", v, "--name", "fixture", ok=False)
        self.assertEqual(self.call("list")["accepted"], v)

    def test_freeze_preserves_files_and_adds_recipe_revision(self):
        v, d = self.make_version()
        self.register(v, d)
        self.call("freeze", "--version", v, "--name", "fixture", ok=False)
        self.call("decide", "--version", v, "--choice", "accept", "--human-quote", "Synthetic choice")
        first = self.call("freeze", "--version", v, "--name", "fixture")
        second = self.call("freeze", "--version", v, "--name", "fixture")
        self.assertEqual(first["recipe"], "fixture@r001")
        self.assertEqual(second["recipe"], "fixture@r002")
        frozen = self.project / first["path"]
        manifest = json.loads((frozen / "recipe.json").read_text())
        for file in manifest["files"]:
            self.assertEqual((frozen / file["snapshot"]).read_bytes(),
                             (self.project / file["path"]).read_bytes())

    def test_registered_media_or_source_cannot_drift(self):
        v, d = self.make_version()
        self.register(v, d)
        self.register(v, d, ok=False)
        self.call("decide", "--version", v, "--choice", "accept", "--human-quote", "Synthetic choice")
        (d / "source/design.md").write_text("Different source.")
        self.call("list", ok=False)
        self.call("freeze", "--version", v, "--name", "fixture", ok=False)

    def test_missing_evidence_and_path_escape_fail(self):
        v, d = self.make_version()
        qa = json.loads((d / "qa.json").read_text())
        qa["checks"][0]["evidence"] = "qa/missing.txt"
        (d / "qa.json").write_text(json.dumps(qa))
        self.register(v, d, ok=False)
        qa["checks"][0]["evidence"] = "../../../../synthetic.mp4"
        (d / "qa.json").write_text(json.dumps(qa))
        self.register(v, d, ok=False)
        self.assertEqual(self.call("list")["versions"][0]["quality"], "unregistered")

    def test_defer_equal_mix_do_not_accept(self):
        v, d = self.make_version()
        self.register(v, d)
        for choice in ("defer", "equal", "mix"):
            self.call("decide", "--version", v, "--choice", choice, "--human-quote", "Synthetic choice")
            self.assertIsNone(self.call("list")["accepted"])
        self.call("decide", "--version", v, "--choice", "accept", "--human-quote", "Synthetic choice")
        self.call("decide", "--version", v, "--choice", "reject", "--human-quote", "Synthetic revocation")
        self.assertIsNone(self.call("list")["accepted"])

    def test_concurrent_new_allocates_unique_versions(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
            results = list(executor.map(lambda i: self.call("new", "--reason", f"Parallel fixture {i}"),
                                        range(4)))
        self.assertEqual(len({r["version"] for r in results}), 4)
        self.assertEqual(len(self.call("list")["versions"]), 4)


if __name__ == "__main__":
    unittest.main()
