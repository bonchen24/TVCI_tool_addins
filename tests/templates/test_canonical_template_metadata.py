import subprocess
import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "generate-template-provenance-metadata.py"


class CanonicalTemplateMetadataTests(unittest.TestCase):
    def test_shared_metadata_is_current_and_only_emitted_from_passing_artifacts(self):
        result = subprocess.run(
            [sys.executable, str(SCRIPT), "--check"],
            cwd=ROOT,
            text=True,
            capture_output=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        self.assertIn("23 canonical templates", result.stdout)


if __name__ == "__main__":
    unittest.main()
