import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TEMPLATE_CATALOG } from "../src/templates/catalog.ts";
import { ADMINISTRATIVE_TEMPLATES } from "../web_app/src/templates/catalog.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (relativePath) => JSON.parse(readFileSync(path.join(root, relativePath), "utf8"));
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const markdown = (value) => String(value ?? "").replaceAll("|", "\\|").replaceAll("\r", " ").replaceAll("\n", " ");
const fromRepo = (runtimePath) => path.join(root, runtimePath.replace(/^[/\\]+/, ""));

const manifestPath = "canonical_templates/generated/provenance.json";
const manifest = readJson(manifestPath);
const canonicalByRuntimePath = new Map(manifest.templates.map((item) => [item.runtimePath, item]));
const reports = [
  "qa/canonical-template-reports/structural.json",
  "qa/canonical-template-reports/deterministic.json",
  "qa/canonical-template-reports/runtime-parity.json",
  "qa/canonical-template-reports/visual.json",
].map((reportPath) => ({ path: reportPath, ...readJson(reportPath), sha256: sha256(readFileSync(path.join(root, reportPath))) }));
const visualReport = reports.find((report) => report.path.endsWith("visual.json"));
const rendererLabel = `${visualReport.renderer.name} ${visualReport.renderer.version}`;

const officeRecords = TEMPLATE_CATALOG.map((record) => ({
  catalog: "Office",
  id: record.id,
  name: record.name,
  organization: record.organization,
  documentType: record.documentType,
  runtimePath: record.verification.runtime.path,
  references: record.referenceSources?.length ? record.referenceSources.join("; ") : "None recorded in catalog",
  verification: record.verification,
}));
const webRecords = ADMINISTRATIVE_TEMPLATES.map((record) => ({
  catalog: "Web app",
  id: record.id,
  name: record.name,
  organization: record.organization,
  documentType: record.vietnameseCategory,
  runtimePath: record.verification.runtime.path,
  references: "None recorded in web catalog",
  verification: record.verification,
}));
const records = [...officeRecords, ...webRecords];
const counts = (items) => Object.fromEntries(["verified", "unverified", "quarantined"].map((status) => [
  status,
  items.filter((record) => record.verification.status === status).length,
]));
const officeCounts = counts(officeRecords);
const webCounts = counts(webRecords);

const lines = [];
const section = (title) => lines.push(`## ${title}`, "");
const table = (header, rows) => {
  lines.push(`| ${header.join(" | ")} |`, `|${header.map(() => "---").join("|")}|`);
  for (const row of rows) lines.push(`| ${row.map(markdown).join(" | ")} |`);
  lines.push("");
};

const existing = readFileSync(path.join(root, "docs/template-audit.md"), "utf8");
const intro = existing.slice(0, existing.indexOf("## Catalog counts")).trimEnd();
const todoStart = existing.indexOf("## Remaining source-detail TODOs");
if (!intro || todoStart < 0) throw new Error("Audit document is missing expected stable intro or TODO section");
lines.push(intro, "");

section("Catalog counts");
table(["Catalog", "Total", "Verified", "Unverified", "Quarantined"], [
  ["Office", officeRecords.length, officeCounts.verified, officeCounts.unverified, officeCounts.quarantined],
  ["Web app", webRecords.length, webCounts.verified, webCounts.unverified, webCounts.quarantined],
]);
lines.push(
  `The generated canonical set contains **${manifest.templates.length} DOCX files**, with generator version **${manifest.generatorVersion}**, rule-spec version **${manifest.ruleSpecVersion}**, and generator SHA-256 **${manifest.generatorSha256}**. Production catalog records are verified only when their generated evidence and matching runtime bytes pass the shared provenance guard. Personal user templates remain selectable as user content and are not official built-ins. Catalogued sample assets remain quarantined from official search and insertion.`,
  "",
);

section("Full catalog audit");
lines.push("The rows below copy identity, runtime mapping, canonical evidence, references, status, and reason from the live catalogs. Runtime SHA values are recomputed from current files.", "");
table(["Catalog", "ID", "Name", "Organization", "Document type", "Runtime path", "Canonical source", "Reference sources", "Runtime exists?", "Runtime SHA-256", "Verification status", "Reason", "Action"], records.map((record) => {
  const runtimePath = record.verification.runtime.path;
  const absoluteRuntimePath = fromRepo(runtimePath);
  const runtimeExists = existsSync(absoluteRuntimePath);
  const canonical = record.verification.canonicalSource;
  const canonicalLabel = canonical
    ? `${canonical.name}; ${canonical.path}; SHA-256 ${canonical.sha256}`
    : "None recorded";
  const action = record.verification.status === "verified"
    ? "Available as a generated verified production template; see canonical QA inventory."
    : record.verification.status === "quarantined"
      ? "Keep quarantined from catalog, search, and insertion."
      : "Resolve provenance and runtime evidence before official selection.";
  return [
    record.catalog, record.id, record.name, record.organization, record.documentType, runtimePath,
    canonicalLabel, record.references, runtimeExists ? "Yes" : "No",
    runtimeExists ? sha256(readFileSync(absoluteRuntimePath)) : "None",
    record.verification.status, record.verification.reason, action,
  ];
}));

section("Canonical source inventory");
lines.push(`All ${manifest.templates.length} canonical DOCX files are generated from versioned template rules. Canonical and runtime paths and SHA-256 values are listed below; every runtime comparison is byte-exact. QA statuses below come from the current per-template reports.`, "");
table(["Template key", "Canonical path", "Canonical SHA-256", "Runtime path", "Runtime SHA-256", "Source-rule classification", "Structural, semantic, deterministic, visual, runtime QA", "Catalog IDs"], manifest.templates.map((item) => {
  const sourceQa = [
    `Structural ${item.structuralQa.status}`,
    `semantic ${item.semanticQa.status}`,
    `deterministic ${item.deterministicQa.status}`,
    `visual ${item.visualQa.status} (${rendererLabel})`,
    `runtime ${item.runtimeParity.status} (${item.comparison})`,
  ].join("; ");
  return [item.key, item.canonicalPath, item.canonicalSha256, item.runtimePath, item.runtimeSha256, item.sourceClassification, sourceQa, item.catalogIds.join("; ") || "None"];
}));

section("Generated source map and rule details");
const ruleDerivedCount = manifest.templates.filter((item) => item.sourceClassification === "rule-derived").length;
const internallyDefinedCount = manifest.templates.filter((item) => item.sourceClassification === "internally-defined").length;
lines.push(`Classification is **${ruleDerivedCount} rule-derived and ${internallyDefinedCount} internally-defined**. “Rule-derived” means the template structure is specified by the versioned rule source and template-specific content rules; “internally-defined” means it follows the app’s documented template schema while remaining versioned, generated, and fully QA-gated.`, "");
table(["Template key", "Normative sources", "Reference sources", "Source notes"], manifest.templates.map((item) => {
  const formatSources = (sources) => sources?.length
    ? sources.map((source) => `${source.label} [${source.id}]`).join("; ")
    : "None recorded";
  return [item.key, formatSources(item.normativeSources), formatSources(item.referenceSources), item.sourceNotes?.join("; ") || "None recorded"];
}));

section("QA report evidence");
lines.push("The report SHA-256 values are checked by the shared metadata generator before evidence can mark a record verified.", "");
table(["QA report", "SHA-256", "Overall status"], reports.map((report) => [report.path, report.sha256, report.status]));

section("Runtime DOCX asset inventory");
lines.push("This inventory lists every DOCX physically present under templates/, excluding protected canonical subtrees. Runtime and dist hashes are computed from the current filesystem. Generated assets are identified by matching canonical provenance; sample assets remain quarantined.", "");
const listRuntimeDocx = (directory, relative = "") => {
  if (!existsSync(directory)) return [];
  const found = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && entry.name.toLowerCase() === "canonical") continue;
    const absolute = path.join(directory, entry.name);
    const child = path.join(relative, entry.name);
    if (entry.isDirectory()) found.push(...listRuntimeDocx(absolute, child));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".docx")) found.push(`/templates/${child.replaceAll("\\", "/")}`);
  }
  return found;
};
table(["Runtime asset", "Runtime SHA-256", "Classification", "dist copy"], listRuntimeDocx(path.join(root, "templates")).sort().map((runtimePath) => {
  const absolutePath = fromRepo(runtimePath);
  const digest = sha256(readFileSync(absolutePath));
  const canonical = canonicalByRuntimePath.get(runtimePath);
  const filename = path.basename(runtimePath).toLowerCase();
  const quarantinedSample = /(?:^|[-/])(?:dang|iemm|tvci|tkv)-sample\.docx$/.test(runtimePath.toLowerCase()) || filename === "sample-template.docx";
  const classification = canonical
    ? "Generated canonical runtime; byte-exact"
    : quarantinedSample
      ? "Quarantined sample/dev asset"
      : "Legacy or unverified runtime asset; not an official canonical";
  const distPath = path.join(root, "dist", runtimePath.replace(/^\//, ""));
  const distCopy = !existsSync(distPath)
    ? "No"
    : sha256(readFileSync(distPath)) === digest
      ? "Yes; hash matches"
      : "Present; hash differs";
  return [runtimePath, digest, classification, distCopy];
}));
lines.push("The unreferenced /templates/sample-template.docx is a generic sample quarantined from catalog, search, and insertion. Catalogued dang-sample, iemm-sample, tvci-sample, and tkv-sample assets are also quarantined and are not promoted as official forms.", "");

const todo = existing.slice(todoStart).trimEnd();
lines.push(todo, "");
writeFileSync(path.join(root, "docs/template-audit.md"), `${lines.join("\n").trimEnd()}\n`, "utf8");
console.log(`Updated template audit: ${manifest.templates.length} canonical templates, ${records.length} catalog records, ${listRuntimeDocx(path.join(root, "templates")).length} runtime DOCX assets.`);
