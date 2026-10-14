#!/usr/bin/env python3
"""Generate the shared runtime TypeScript metadata from canonical QA artifacts."""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "canonical_templates" / "generated" / "provenance.json"
SPEC_PATH = ROOT / "templates" / "specs" / "administrative-templates.v1.json"
OUTPUT_PATH = ROOT / "src" / "templates" / "generated-canonical-metadata.ts"
QA_ROOT = ROOT / "qa" / "canonical-template-reports"
GENERATOR_PATH = ROOT / "scripts" / "generate-canonical-templates.py"


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


def read_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def fail(message: str) -> None:
    raise ValueError(message)


def checked_report(root: Path, entry: dict[str, Any], key: str, label: str) -> dict[str, Any]:
    report_path = root / entry["reportPath"]
    if not report_path.is_file():
        fail(f"{label} report is missing: {entry['reportPath']}")
    actual_sha256 = sha256_file(report_path)
    if actual_sha256 != entry.get("sha256"):
        fail(f"{label} report SHA-256 is stale: {entry['reportPath']}")
    report = read_json(report_path)
    if report.get("status") != "passed":
        fail(f"{label} report did not pass: {entry['reportPath']}")
    records = {item.get("templateKey"): item for item in report.get("templates", [])}
    result = records.get(key)
    if not result or result.get("status") != "passed":
        fail(f"{label} QA did not pass for {key}")
    return result


def build_metadata(root: Path = ROOT) -> dict[str, Any]:
    manifest = read_json(root / MANIFEST_PATH.relative_to(ROOT))
    spec = read_json(root / SPEC_PATH.relative_to(ROOT))
    if manifest.get("ruleSpecVersion") != spec.get("ruleSpecVersion"):
        fail("Canonical provenance and rule specification versions differ.")
    if manifest.get("generatorSha256") != sha256_file(root / GENERATOR_PATH.relative_to(ROOT)):
        fail("Canonical provenance generator SHA-256 does not match the current generator.")

    manifest_records = {item["key"]: item for item in manifest.get("templates", [])}
    spec_records = {item["key"]: item for item in spec.get("templates", [])}
    if len(manifest_records) != 23 or set(manifest_records) != set(spec_records):
        fail("The canonical manifest must contain exactly the 23 rule-spec templates.")

    output_records = []
    for key, item in manifest_records.items():
        template = spec_records[key]
        canonical_path = root / "canonical_templates" / "generated" / item["canonicalFile"]
        runtime_path = item["runtimePath"]
        runtime_parts = Path(runtime_path.lstrip("/")).parts
        if not runtime_parts or runtime_parts[0] != "templates" or ".." in runtime_parts:
            fail(f"Unsafe runtime path for {key}: {runtime_path}")
        runtime_file = root.joinpath(*runtime_parts)

        if template.get("runtimePath") != runtime_path:
            fail(f"Rule spec and provenance runtime paths differ for {key}.")
        if not canonical_path.is_file() or sha256_file(canonical_path) != item.get("canonicalSha256"):
            fail(f"Canonical DOCX is missing or has a stale SHA-256 for {key}.")
        if not runtime_file.is_file():
            fail(f"Runtime DOCX is missing for {key}: {runtime_path}")
        if runtime_file.read_bytes() != canonical_path.read_bytes():
            fail(f"Runtime DOCX is not byte-exact to canonical for {key}: {runtime_path}")
        if sha256_file(runtime_file) != item.get("canonicalSha256") or item.get("runtimeSha256") != item.get("canonicalSha256"):
            fail(f"Runtime SHA-256 is stale for {key}.")
        if item.get("comparison") != "byte-exact" or not item.get("catalogIds"):
            fail(f"Generated provenance is incomplete for {key}.")

        structural = checked_report(root, item["structuralQa"], key, "Structural")
        semantic = checked_report(root, item["semanticQa"], key, "Semantic")
        deterministic = checked_report(root, item["deterministicQa"], key, "Deterministic")
        visual = checked_report(root, item["visualQa"], key, "Visual")
        parity = checked_report(root, item["runtimeParity"], key, "Runtime parity")
        if structural.get("status") != "passed" or semantic.get("status") != "passed":
            fail(f"Structural or semantic QA did not pass for {key}.")
        if deterministic.get("canonicalSha256") != item.get("canonicalSha256"):
            fail(f"Determinism report does not cover the canonical bytes for {key}.")
        report_visual_qa = visual.get("visualQa", {})
        if (
            report_visual_qa.get("status") != "passed"
            or not visual.get("pages")
            or not visual.get("pageImages")
            or not item["visualQa"].get("renderer")
        ):
            fail(f"Visual QA is missing renderer or page evidence for {key}.")
        if parity.get("runtimeSha256") != item.get("canonicalSha256") or parity.get("comparison") != "byte-exact":
            fail(f"Runtime parity report does not match canonical bytes for {key}.")

        output_records.append(item)

    templates_root = root / "templates"
    runtime_assets = {}
    for file_path in sorted(templates_root.rglob("*.docx")):
        if "canonical" in file_path.relative_to(templates_root).parts:
            continue
        path = "/templates/" + file_path.relative_to(templates_root).as_posix()
        runtime_assets[path] = sha256_file(file_path)

    qa_report_hashes = {}
    for report_name in ("structural.json", "deterministic.json", "runtime-parity.json", "visual.json"):
        report_path = root / "qa" / "canonical-template-reports" / report_name
        qa_report_hashes["qa/canonical-template-reports/" + report_name] = sha256_file(report_path)

    return {
        "formatVersion": manifest["formatVersion"],
        "ruleSpecVersion": manifest["ruleSpecVersion"],
        "generatorVersion": manifest["generatorVersion"],
        "generatorSha256": manifest["generatorSha256"],
        "qaReportSha256": qa_report_hashes,
        "templates": output_records,
        "runtimeAssets": runtime_assets,
    }


def render_typescript(metadata: dict[str, Any]) -> str:
    serialized = json.dumps(metadata, ensure_ascii=False, indent=2)
    return (
        "/** Generated from canonical_templates/generated/provenance.json and "
        "qa/canonical-template-reports/*.json. Do not edit by hand. */\n"
        "export const GENERATED_CANONICAL_TEMPLATE_METADATA = "
        + serialized
        + " as const;\n"
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if generated TypeScript metadata is stale")
    parser.add_argument("--output", type=Path, default=OUTPUT_PATH)
    args = parser.parse_args(argv)
    try:
        content = render_typescript(build_metadata())
    except (KeyError, OSError, TypeError, ValueError) as error:
        print(f"Template provenance metadata generation failed: {error}", file=sys.stderr)
        return 1

    output = args.output
    if args.check:
        if not output.is_file() or output.read_text(encoding="utf-8") != content:
            print(f"Generated template provenance metadata is stale: {output}", file=sys.stderr)
            return 1
        print(f"Template provenance metadata is current ({len(build_metadata()['templates'])} canonical templates).")
        return 0

    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(content, encoding="utf-8", newline="\n")
    print(f"Generated shared template provenance metadata at {output}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
