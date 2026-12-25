"""Private, synthetic fixtures; no live assets, accounts or publishing."""
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from deliver import deliver, digest


class DeliveryTest(unittest.TestCase):
    def setUp(self):
        box = tempfile.TemporaryDirectory()
        self.addCleanup(box.cleanup)
        self.src, self.dest = Path(box.name) / "work", Path(box.name) / "brand"
        self.src.mkdir()
        self.dest.mkdir()
        self.other = self.dest / "other.mp4"
        self.other.write_bytes(b"another film")

        def fixture(name, content):
            f = self.src / name
            f.parent.mkdir(exist_ok=True, parents=True)
            f.write_bytes(content)
            return dict(path=name, sha256=digest(f))

        self.plan = dict(source=str(self.src), destination=str(self.dest),
                         brand="demo", work="film-1", name="片名", revision="B-v2",
                         final=fixture(".video-production/versions/v002/output/B-v2.mp4", b"chosen"),
                         assets=[dict(fixture("B.mp4", b"older"), to="候選/B.mp4"),
                                 dict(fixture("raw.mov", b"original"), to="原片/raw.mov"),
                                 dict(fixture("notes.md", b"notes"), to="紀錄/notes.md")])

    def test_preview_and_selected_revision(self):
        self.assertEqual(deliver(self.plan)["mode"], "preview")
        self.assertEqual(list(self.dest.iterdir()), [self.other])
        result = deliver(self.plan, True)
        self.assertEqual(Path(result["final"]).read_bytes(), b"chosen")
        self.assertEqual(set(x.name for x in self.dest.iterdir()), {"片名.mp4", "素材", "other.mp4"})
        for asset in self.plan["assets"]:
            self.assertEqual(digest(self.dest / "素材" / "片名" / asset["to"]), asset["sha256"])
            self.assertEqual(digest(self.src / asset["path"]), asset["sha256"])
        self.assertTrue(all(f["reuse"] for f in deliver(self.plan, True)["files"]))
        self.assertEqual(self.other.read_bytes(), b"another film")

    def test_existing_conflict_blocks_every_write(self):
        old = self.dest / "片名.mp4"
        old.write_bytes(b"do not overwrite")
        with self.assertRaises(ValueError):
            deliver(self.plan, True)
        self.assertFalse((self.dest / "素材").exists())
        self.assertEqual(old.read_bytes(), b"do not overwrite")

    def test_no_assets_no_folder(self):
        self.plan["assets"] = []
        self.assertIsNone(deliver(self.plan, True)["assets"])
        self.assertFalse((self.dest / "素材").exists())

    def test_stale_selection_wrong_hash(self):
        self.plan["final"]["path"] = "B.mp4"
        with self.assertRaises(ValueError):
            deliver(self.plan, True)
        self.assertEqual(list(self.dest.iterdir()), [self.other])

    def test_no_escape_or_alias(self):
        for target in ("../../lost.mov", "/absolute", "候選/b.mp4", "候選", "."):
            self.plan["assets"][1]["to"] = target
            with self.assertRaises(ValueError):
                deliver(self.plan, True)
        self.assertEqual(list(self.dest.iterdir()), [self.other])

    def test_no_link_following(self):
        if os.name == "nt":
            subprocess.run(["cmd", "/c", "mklink", "/J", str(self.dest / "素材"), str(self.src)], check=True)
        else:
            (self.dest / "素材").symlink_to(self.src)
        with self.assertRaises(ValueError):
            deliver(self.plan, True)
        self.assertFalse((self.src / "片名").exists())


if __name__ == "__main__":
    unittest.main()
