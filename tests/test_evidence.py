"""Counterexamples for the escrow report verifier, including python -O."""
import copy
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
HISTORICAL = json.loads((ROOT / "evidence/runtime.json").read_text())
# A synthetic unit-test record, not a fresh native run. Use the retained
# reply fixtures but bind the disposable in-memory test record to today's
# compiler; the historical file itself remains unchanged.
REPORT = copy.deepcopy(HISTORICAL)
REPORT["forge_compiler_sha256"] = hashlib.sha256(
    (ROOT / "rhoforge/compiler.py").read_bytes()).hexdigest()


class EvidenceGate(unittest.TestCase):
    def check(self, value, expected):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "report.json"
            path.write_text(value if isinstance(value, str) else json.dumps(value))
            for flags in ([], ["-O"]):
                result = subprocess.run(
                    [sys.executable, *flags, "tools/check_evidence.py", str(path)],
                    cwd=ROOT, env={**os.environ, "PYTHONPATH": str(ROOT)},
                    capture_output=True, text=True,
                )
                self.assertEqual(result.returncode, expected, result.stdout + result.stderr)
                self.assertEqual("PASS:" in result.stdout, expected == 0)

    def test_synthetic_report_and_order_independent_fixtures(self):
        self.check(HISTORICAL, 1)
        self.check(REPORT, 0)
        reordered = copy.deepcopy(REPORT)
        reordered["fixtures"].reverse()
        self.check(reordered, 0)

    def test_tampered_identity_or_repetition_fails_closed(self):
        for key, value in (("binary_sha256", "0" * 64), ("binary_commit", "1" * 40),
                           ("repeats", 4), ("passed", 1), ("peer_count", False),
                           ("forge_source_sha256", "0" * 64)):
            with self.subTest(key=key):
                report = copy.deepcopy(REPORT)
                report[key] = value
                self.check(report, 1)

    def test_bad_reply_duplicate_fixture_and_duplicate_json_key_fail(self):
        report = copy.deepcopy(REPORT)
        report["fixtures"][0]["observed"][0] = []
        self.check(report, 1)
        report = copy.deepcopy(REPORT)
        report["fixtures"][1] = report["fixtures"][0]
        self.check(report, 1)
        self.check(json.dumps(REPORT)[:-1] + ', "passed": true}', 1)
        # Python bools compare equal to integers, but are different JSON values.
        report = copy.deepcopy(REPORT)
        self.assertEqual(report["fixtures"][0]["expected"][0][2], 0)
        report["fixtures"][0]["expected"][0][2] = False
        self.check(report, 1)
