"""Check that the static reference instrument carries exact compiler tables."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest

from rhoforge.partition import compile_partitioned

ROOT = Path(__file__).resolve().parents[1]


class SiteBuild(unittest.TestCase):
    def test_static_assets_and_source_bindings(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "site"
            subprocess.run([sys.executable, "site-src/build.py", str(out)],
                           cwd=ROOT, env={**os.environ, "PYTHONPATH": str(ROOT)}, check=True,
                           capture_output=True)
            html = (out / "index.html").read_text()
            names = re.findall(r'(?:src|href)="((?:forge|reference)\.[a-f0-9]{16}\.(?:js|css|json))"', html)
            self.assertEqual(len(names), 3)
            for name in names:
                content = (out / name).read_bytes()
                self.assertEqual(name.split(".")[1], hashlib.sha256(content).hexdigest()[:16])
            fixture = json.loads((out / next(n for n in names if n.endswith(".json"))).read_text())
            manifest, _ = compile_partitioned(json.loads((ROOT / "examples/venues.json").read_text()))
            self.assertEqual(fixture["source_sha256"], manifest["source_sha256"])
            self.assertEqual(fixture["spec_sha256"], manifest["spec_sha256"])
            self.assertEqual(fixture["lanes"], {k: manifest["lanes"][k] for k in ("free_a","free_b")})
            script = (out / next(n for n in names if n.endswith(".js"))).read_text()
            self.assertIn(json.dumps(fixture, sort_keys=True,separators=(",",":")), script)
            self.assertEqual((out / "LICENSE").read_bytes(), (ROOT / "LICENSE").read_bytes())
            self.assertTrue((out / ".nojekyll").exists())
