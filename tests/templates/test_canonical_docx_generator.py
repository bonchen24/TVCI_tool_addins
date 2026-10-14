import hashlib
import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

from docx import Document


ROOT = Path(__file__).resolve().parents[2]
GENERATOR = ROOT / "scripts" / "generate-canonical-templates.py"
SPEC = ROOT / "templates" / "specs" / "administrative-templates.v1.json"


def load_generator():
    spec = importlib.util.spec_from_file_location("canonical_docx_generator_width_tests", GENERATOR)
    if spec is None or spec.loader is None:
        raise AssertionError(f"Cannot load {GENERATOR}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def paragraph_rule_width_twips(paragraph, container_width_twips):
    p_pr = paragraph._p.pPr
    indent = p_pr.find("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}ind") if p_pr is not None else None
    left = int(indent.get("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}left", "0")) if indent is not None else 0
    right = int(indent.get("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}right", "0")) if indent is not None else 0
    return container_width_twips - left - right


def estimated_text_width_twips(text, font_pt):
    width = sum(0.62 if char.isupper() else 0.52 for char in text)
    return width * font_pt * 20


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


class CanonicalDocxGeneratorTests(unittest.TestCase):
    def test_canonical_rule_widths_follow_text_length_and_keep_solid_centered_borders(self):
        generator = load_generator()
        spec = generator.load_spec(SPEC)
        spec["organizations"]["IEMM"]["issuingAgency"] = "XXXXXXXXXX"
        spec["organizations"]["IEMM"]["department"] = ""
        spec["commonStyle"]["nationalMotto"]["text"] = "xxxxxxxxxx"

        template = next(
            item
            for item in spec["templates"]
            if item["organization"] == "IEMM"
            and any(
                block.get("style") == "subjectBold"
                for block in spec["documentTypes"][item["typeSchema"]]["blocks"]
            )
        )
        for block in spec["documentTypes"][template["typeSchema"]]["blocks"]:
            if block.get("style") == "subjectBold":
                block["text"] = "xxxxxxxxxx"

        document = generator.build_document(spec, template)
        header = document.tables[0]
        agency = header.cell(0, 0).paragraphs[1]
        motto = header.cell(0, 1).paragraphs[1]
        subject = next(paragraph for paragraph in document.paragraphs if paragraph.text == "xxxxxxxxxx")
        usable_page_twips = (
            document.sections[0].page_width.twips
            - document.sections[0].left_margin.twips
            - document.sections[0].right_margin.twips
        )

        agency_width = paragraph_rule_width_twips(agency, header.cell(0, 0).width.twips)
        motto_width = paragraph_rule_width_twips(motto, header.cell(0, 1).width.twips)
        subject_width = paragraph_rule_width_twips(subject, usable_page_twips)
        agency_ratio = agency_width / estimated_text_width_twips("XXXXXXXXXX", 12)
        motto_ratio = motto_width / estimated_text_width_twips("xxxxxxxxxx", 13)
        subject_ratio = subject_width / estimated_text_width_twips("xxxxxxxxxx", 13)

        self.assertGreaterEqual(agency_ratio, 1 / 3)
        self.assertLessEqual(agency_ratio, 1 / 2)
        self.assertAlmostEqual(motto_ratio, 1.0, delta=0.03)
        self.assertGreaterEqual(subject_ratio, 1 / 3)
        self.assertLessEqual(subject_ratio, 1 / 2)
        for paragraph in (agency, motto, subject):
            self.assertEqual(paragraph.alignment, 1)  # WD_ALIGN_PARAGRAPH.CENTER
            borders = paragraph._p.pPr.find("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}pBdr")
            self.assertEqual(borders.find("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}bottom").get("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}val"), "single")

    def test_generates_all_documents_deterministically_without_syncing_runtime(self):
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary) / "generated"
            command = [sys.executable, str(GENERATOR), "generate", "--spec", str(SPEC), "--output-dir", str(output)]
            first = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, check=False)
            self.assertEqual(first.returncode, 0, first.stdout + first.stderr)

            first_files = sorted(output.rglob("*.docx"))
            self.assertEqual(len(first_files), 23)
            first_hashes = {path.relative_to(output).as_posix(): sha256(path) for path in first_files}
            manifest_path = output / "provenance.json"
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            self.assertEqual(manifest["ruleSpecVersion"], "1.0.3")
            self.assertEqual(manifest["generatorVersion"], "1.0.2")
            self.assertEqual(len(manifest["templates"]), 23)
            self.assertRegex(manifest["generatorSha256"], r"^[a-f0-9]{64}$")
            self.assertFalse((Path(temporary) / "templates").exists())

            for path in first_files:
                Document(str(path))
                with zipfile.ZipFile(path) as package:
                    infos = package.infolist()
                    self.assertEqual([info.filename for info in infos], sorted(info.filename for info in infos))
                    self.assertTrue(all(info.date_time == (1980, 1, 1, 0, 0, 0) for info in infos))

            second = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, check=False)
            self.assertEqual(second.returncode, 0, second.stdout + second.stderr)
            second_hashes = {path.relative_to(output).as_posix(): sha256(path) for path in sorted(output.rglob("*.docx"))}
            self.assertEqual(first_hashes, second_hashes)

            entries = {item["key"]: item for item in manifest["templates"]}
            self.assertNotEqual(entries["iemm-bao-cao"]["canonicalFile"], entries["iemm-ke-hoach"]["canonicalFile"])
            self.assertNotEqual(entries["iemm-bao-cao"]["canonicalFile"], entries["iemm-van-ban-co-ten-loai"]["canonicalFile"])


if __name__ == "__main__":
    unittest.main()
