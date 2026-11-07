$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$skillNames = @('impeccable', 'graphify', 'doc', 'pdf', 'docx-fidelity')
$skillRoots = @('.agents/skills', '.agent/skills')
$failures = [Collections.Generic.List[string]]::new()
foreach ($relativeRoot in $skillRoots) {
  foreach ($name in $skillNames) {
    $skillPath = Join-Path $root (Join-Path $relativeRoot (Join-Path $name 'SKILL.md'))
    if (-not (Test-Path -LiteralPath $skillPath -PathType Leaf)) {
      $failures.Add("Missing $relativeRoot/$name/SKILL.md")
      continue
    }
    $content = Get-Content -LiteralPath $skillPath -Raw
    if ($content -notmatch '(?m)^---\s*\r?\n') {
      $failures.Add("Missing YAML frontmatter: $relativeRoot/$name/SKILL.md")
    }
  }
}
$requiredFiles = @(
  '.agent/skills/ui-ux-pro-max/SKILL.md',
  '.agents/skills/doc/assets/doc.png',
  '.agents/skills/pdf/assets/pdf.png',
  '.agent/skills/doc/assets/doc.png',
  '.agent/skills/pdf/assets/pdf.png',
  '.agents/skills/graphify/.graphify_version',
  '.agents/skills/graphify/references/query.md',
  '.agents/skills/doc/scripts/render_docx.py',
  '.agents/skills/impeccable/scripts/impeccable.cmd',
  'docs/tooling/agent-skills.md'
)
foreach ($relativePath in $requiredFiles) {
  if (-not (Test-Path -LiteralPath (Join-Path $root $relativePath) -PathType Leaf)) {
    $failures.Add("Missing required file: $relativePath")
  }
}
foreach ($relativePath in @('.agents/skills/graphify/SKILL.md', '.agent/skills/graphify/SKILL.md')) {
  $content = Get-Content -LiteralPath (Join-Path $root $relativePath) -Raw -ErrorAction SilentlyContinue
  if ($content -notmatch 'Local safety constraints for this repository') {
    $failures.Add("Graphify local safety guidance missing: $relativePath")
  }
}
if ($failures.Count -gt 0) {
  $failures | ForEach-Object { Write-Error $_ }
  exit 1
}
Write-Output 'PASS: Codex and Antigravity skill entrypoints and supporting paths are present.'
Write-Output ('PASS: checked {0} skills across {1} roots; existing UI UX Pro Max preserved.' -f $skillNames.Count, $skillRoots.Count)
