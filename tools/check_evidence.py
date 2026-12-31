"""Validate the pinned escrow fixture report; never rely on Python assertions."""
from pathlib import Path
import argparse
import hashlib
import json

from rhoforge.compiler import compile_workflow
from probe_generated import cases, exhaustive, multiset

ROOT = Path(__file__).resolve().parents[1]
BINARY_SHA256 = "232d12bd5d3fadc8371c26ec6a888ea48a4062b1187bb63c35b9d19423f28ead"
BINARY_COMMIT = "e63b7e5a8ccfcc25ff64860ac989d95a748eaaca"
REPEATS = 5


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def unique_pairs(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"duplicate evidence key: {key}")
        result[key] = value
    return result


def verify(report):
    manifest, source = compile_workflow(json.loads((ROOT / "examples/escrow.json").read_text()))
    repeated = {name: replies for name, _, replies in cases(manifest, source)}
    single = {name: replies for name, _, replies in exhaustive(manifest, source)}
    expected = {**repeated, **single}
    require(report["binary_sha256"] == BINARY_SHA256, "wrong runtime binary digest")
    require(report["binary_commit"] == BINARY_COMMIT, "wrong runtime commit")
    require(type(report["repeats"]) is int and report["repeats"] == REPEATS, "wrong repeat count")
    for path, key in [
        ("rhoforge/compiler.py", "forge_compiler_sha256"),
        ("tools/probe_generated.py", "probe_sha256"),
        ("tools/isolated_rholo.py", "harness_sha256"),
    ]:
        require(hashlib.sha256((ROOT / path).read_bytes()).hexdigest() == report[key],
                "stale source " + path)
    require(report["forge_spec_sha256"] == manifest["spec_sha256"], "wrong spec digest")
    require(report["forge_source_sha256"] == manifest["source_sha256"], "wrong generated digest")
    require(report["passed"] is True and type(report["peer_count"]) is int
            and report["peer_count"] == 0, "failed or nonisolated run")
    before, after = report["block_height_before"], report["block_height_after"]
    require(type(before) is int and type(after) is int and before >= 0 and before == after,
            "invalid or changed block height")
    rows = report["fixtures"]
    require(isinstance(rows, list) and type(report["fixture_count"]) is int
            and len(rows) == len(expected) == report["fixture_count"] == 131,
            "wrong fixture count")
    seen, runs = set(), 0
    for row in rows:
        name = row["fixture"]
        require(name not in seen and name in expected, "duplicate or unknown fixture")
        seen.add(name)
        require(row["passed"] is True and row["errors"] == []
                and json.dumps(row["expected"], separators=(",", ":"))
                == json.dumps(expected[name], separators=(",", ":")), "fixture failure: " + name)
        observed = row["observed"]
        require(isinstance(observed, list)
                and len(observed) == (REPEATS if name in repeated else 1),
                "wrong fixture repetition: " + name)
        require(all(multiset(value) == multiset(expected[name]) for value in observed),
                "reply mismatch: " + name)
        runs += len(observed)
    require(seen == set(expected) and runs == 151, "incomplete fixture coverage")
    return runs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path, nargs="?", default=ROOT / "evidence/runtime.json")
    args = parser.parse_args()
    try:
        report = json.loads(args.path.read_text(), object_pairs_hook=unique_pairs,
                            parse_constant=lambda value: require(False, "nonfinite evidence value"))
        runs = verify(report)
    except (ValueError, TypeError, KeyError, OSError, AttributeError, RecursionError) as error:
        parser.exit(1, f"FAIL: {error}\n")
    print(f"PASS: pinned runtime identity, source binding and {runs} concrete reply multisets")


if __name__ == "__main__":
    main()
