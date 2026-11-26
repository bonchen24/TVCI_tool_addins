import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const ALLOWED_ROOT_MD = new Set([
  "AGENTS.md",
  "GEMINI.md",
  "CLAUDE.md",
  "design.md",
  "README.md",
  "PROJECT.md",
  "PROJECT_MEMORY.md",
  "README_DEPLOYMENT.md",
  "TEST_INFRA.md",
  "TEST_READY.md",
]);

const AGENT_GUIDES = ["AGENTS.md", "GEMINI.md", "CLAUDE.md"];
const LINK_CHECK_FILES = [
  "AGENTS.md",
  "GEMINI.md",
  "CLAUDE.md",
  "README.md",
  "docs/README.md",
  "docs/DOCUMENTATION_RULES.md",
];

const errors = [];

// 1. Check root Markdown allowlist
for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
    if (!ALLOWED_ROOT_MD.has(entry.name)) {
      errors.push(`Unexpected root Markdown file: ${entry.name} (move to docs/ per docs/DOCUMENTATION_RULES.md)`);
    }
  }
}

// 2. Check core governance files exist
for (const req of ["docs/DOCUMENTATION_RULES.md", "docs/README.md", ...AGENT_GUIDES]) {
  if (!existsSync(path.join(root, req))) {
    errors.push(`Missing required documentation file: ${req}`);
  }
}

// 3. Check agent guides reference docs/DOCUMENTATION_RULES.md
for (const guide of AGENT_GUIDES) {
  const fullPath = path.join(root, guide);
  if (!existsSync(fullPath)) continue;
  const content = readFileSync(fullPath, "utf8");
  if (!content.includes("docs/DOCUMENTATION_RULES.md")) {
    errors.push(`${guide} must reference docs/DOCUMENTATION_RULES.md`);
  }
}

// 4. Check relative Markdown links in core documentation
const linkRegex = /\[[^\]]*\]\(([^)]+)\)/g;
for (const relFile of LINK_CHECK_FILES) {
  const fullPath = path.join(root, relFile);
  if (!existsSync(fullPath)) continue;
  const content = readFileSync(fullPath, "utf8");
  const baseDir = path.dirname(fullPath);

  for (const match of content.matchAll(linkRegex)) {
    const rawTarget = match[1].trim();
    if (
      !rawTarget ||
      rawTarget.startsWith("http://") ||
      rawTarget.startsWith("https://") ||
      rawTarget.startsWith("mailto:") ||
      rawTarget.startsWith("#")
    ) {
      continue;
    }
    const cleanTarget = rawTarget.split("#")[0].split("?")[0];
    if (!cleanTarget) continue;
    const resolved = path.resolve(baseDir, cleanTarget);
    if (!existsSync(resolved)) {
      errors.push(`Broken link in ${relFile}: (${rawTarget}) -> ${path.relative(root, resolved)}`);
    }
  }
}

if (errors.length > 0) {
  console.error("FAIL: Documentation governance check failed:");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log("PASS: Documentation governance check succeeded (root allowlist, agent guides, core links).");
