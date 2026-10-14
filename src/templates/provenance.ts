import { GENERATED_CANONICAL_TEMPLATE_METADATA } from "./generated-canonical-metadata.ts";

export type TemplateVerificationStatus = "verified" | "unverified" | "quarantined";

export interface TemplateQaEvidence {
  status: "passed" | "failed" | "unverified";
  reportPath: string;
  sha256: string;
}

export interface ExternalCanonicalDocxSource {
  kind: "official-canonical-docx";
  name: string;
  path: string;
  id?: string;
  version?: string;
  effectiveDate?: string;
  sha256: string;
}

export interface GeneratedCanonicalDocxSource {
  kind: "generated-canonical";
  name: string;
  path: string;
  sha256: string;
  version?: string;
  ruleSpecVersion: string;
  generatorVersion: string;
  generatorSha256: string;
  normativeSources: Array<{ label: string; id: string }>;
  referenceSources: string[];
  sourceClassification: string;
  sourceNotes: string[];
  structuralQa: TemplateQaEvidence;
  semanticQa: TemplateQaEvidence;
  deterministicQa: TemplateQaEvidence;
  visualQa: { status: "passed" | "failed" | "unverified"; renderer?: string; reportPath: string; sha256: string };
  runtimeParityQa: TemplateQaEvidence & { comparison: "byte-exact" | "content-controls-only" };
}

export type CanonicalDocxSource = ExternalCanonicalDocxSource | GeneratedCanonicalDocxSource;

export interface RuntimeDocxEvidence {
  path: string;
  sha256: string | null;
  derivedFromCanonicalSha256?: string;
  comparison?: "byte-exact" | "content-controls-only";
}

export interface TemplateVerification {
  status: TemplateVerificationStatus;
  reason: string;
  canonicalSource: CanonicalDocxSource | null;
  runtime: RuntimeDocxEvidence;
}

type GeneratedCanonicalArtifact = typeof GENERATED_CANONICAL_TEMPLATE_METADATA.templates[number];
const QA_REPORT_HASHES = GENERATED_CANONICAL_TEMPLATE_METADATA.qaReportSha256 as unknown as Readonly<Record<string, string>>;
const RUNTIME_ASSET_HASHES = GENERATED_CANONICAL_TEMPLATE_METADATA.runtimeAssets as unknown as Readonly<Record<string, string>>;

const GENERATED_CANONICAL_BY_CATALOG_ID = new Map<string, GeneratedCanonicalArtifact>();
for (const generated of GENERATED_CANONICAL_TEMPLATE_METADATA.templates) {
  for (const catalogId of generated.catalogIds) {
    const normalizedId = catalogId.startsWith("web:") ? catalogId.slice("web:".length) : catalogId;
    GENERATED_CANONICAL_BY_CATALOG_ID.set(normalizedId, generated);
  }
}

const QUARANTINED_SAMPLE_IDS = new Set([
  "dang-sample",
  "dang-sample-001",
  "iemm-sample-001",
  "sample-template",
  "tkv-sample",
  "tvci-sample",
  "tvci-sample-001",
]);

const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const CANONICAL_ROOT_PATTERN = /^\/?(?:canonical_templates\/|templates\/canonical\/).+\.docx$/i;

function isSha256(value: string | null | undefined): value is string {
  return SHA256_PATTERN.test(value ?? "");
}

function isCanonicalDocxPath(value: string): boolean {
  const normalized = value.replace(/\\/g, "/");
  return !normalized.split("/").includes("..") && CANONICAL_ROOT_PATTERN.test(normalized);
}

function qaEvidencePassed(evidence: TemplateQaEvidence | undefined): boolean {
  return Boolean(evidence
    && evidence.status === "passed"
    && evidence.reportPath
    && isSha256(evidence.sha256));
}

function generatedCanonicalSource(generated: GeneratedCanonicalArtifact): GeneratedCanonicalDocxSource {
  return {
    kind: "generated-canonical",
    name: generated.name,
    path: generated.canonicalPath,
    sha256: generated.canonicalSha256,
    ruleSpecVersion: GENERATED_CANONICAL_TEMPLATE_METADATA.ruleSpecVersion,
    generatorVersion: GENERATED_CANONICAL_TEMPLATE_METADATA.generatorVersion,
    generatorSha256: GENERATED_CANONICAL_TEMPLATE_METADATA.generatorSha256,
    normativeSources: generated.normativeSources.map(({ id, label }) => ({ id, label })),
    referenceSources: generated.referenceSources.map(({ label }) => label),
    sourceClassification: generated.sourceClassification,
    sourceNotes: [...generated.sourceNotes],
    structuralQa: { ...generated.structuralQa },
    semanticQa: { ...generated.semanticQa },
    deterministicQa: { ...generated.deterministicQa },
    visualQa: { ...generated.visualQa },
    runtimeParityQa: { ...generated.runtimeParity },
  };
}

function generatedEvidencePassed(generated: GeneratedCanonicalArtifact, runtimePath: string): boolean {
  const canonical = generatedCanonicalSource(generated);
  return Boolean(
    runtimePath === generated.runtimePath
      && generated.comparison === "byte-exact"
      && generated.runtimeSha256 === generated.canonicalSha256
      && canonical.ruleSpecVersion
      && canonical.generatorVersion
      && isSha256(canonical.generatorSha256)
      && canonical.normativeSources.length > 0
      && canonical.normativeSources.every((source) => Boolean(source.id && source.label))
      && canonical.referenceSources.length > 0
      && canonical.sourceClassification
      && qaEvidencePassed(canonical.structuralQa)
      && qaEvidencePassed(canonical.semanticQa)
      && qaEvidencePassed(canonical.deterministicQa)
      && qaEvidencePassed(canonical.visualQa)
      && Boolean(canonical.visualQa.renderer)
      && qaEvidencePassed(canonical.runtimeParityQa)
      && canonical.runtimeParityQa.comparison === "byte-exact"
      && canonical.runtimeParityQa.sha256 === QA_REPORT_HASHES[canonical.runtimeParityQa.reportPath]
      && canonical.structuralQa.sha256 === QA_REPORT_HASHES[canonical.structuralQa.reportPath]
      && canonical.semanticQa.sha256 === QA_REPORT_HASHES[canonical.semanticQa.reportPath]
      && canonical.deterministicQa.sha256 === QA_REPORT_HASHES[canonical.deterministicQa.reportPath]
      && canonical.visualQa.sha256 === QA_REPORT_HASHES[canonical.visualQa.reportPath]
      && RUNTIME_ASSET_HASHES[generated.runtimePath] === generated.canonicalSha256
  );
}

export function createBundledTemplateVerification(id: string, runtimePath: string): TemplateVerification {
  const runtimeSha256 = RUNTIME_ASSET_HASHES[runtimePath] ?? null;
  if (QUARANTINED_SAMPLE_IDS.has(id)) {
    return {
      status: "quarantined",
      reason: "Generic/sample template retained for development and audit only.",
      canonicalSource: null,
      runtime: { path: runtimePath, sha256: runtimeSha256 },
    };
  }

  const generated = GENERATED_CANONICAL_BY_CATALOG_ID.get(id);
  if (!generated) {
    return {
      status: "unverified",
      reason: "No generated canonical evidence is mapped to this production catalog record.",
      canonicalSource: null,
      runtime: { path: runtimePath, sha256: runtimeSha256 },
    };
  }

  const canonicalSource = generatedCanonicalSource(generated);
  const verified = generatedEvidencePassed(generated, runtimePath)
    && runtimeSha256 === generated.canonicalSha256;
  return {
    status: verified ? "verified" : "unverified",
    reason: verified
      ? "Generated from the versioned rule specification; structural, semantic, deterministic, visual and runtime parity evidence passed."
      : "Generated canonical evidence is incomplete, failed QA, or does not match the catalog runtime asset.",
    canonicalSource,
    runtime: {
      path: runtimePath,
      sha256: runtimeSha256,
      ...(verified ? {
        derivedFromCanonicalSha256: generated.canonicalSha256,
        comparison: "byte-exact" as const,
      } : {}),
    },
  };
}

export function hasCompleteVerifiedProvenance(verification?: TemplateVerification): boolean {
  if (!verification || verification.status !== "verified") return false;
  const canonical = verification.canonicalSource;
  const runtime = verification.runtime;
  if (!canonical || !isCanonicalDocxPath(canonical.path) || !isSha256(canonical.sha256)) return false;
  if (!runtime.path || !isSha256(runtime.sha256)) return false;
  if (runtime.derivedFromCanonicalSha256 !== canonical.sha256) return false;
  if (runtime.comparison !== "byte-exact" && runtime.comparison !== "content-controls-only") return false;
  if (runtime.comparison === "byte-exact" && runtime.sha256 !== canonical.sha256) return false;
  if (canonical.kind === "official-canonical-docx") return true;

  const generatedCanonical = canonical;

  return Boolean(
    generatedCanonical.ruleSpecVersion
      && generatedCanonical.generatorVersion
      && isSha256(generatedCanonical.generatorSha256)
      && generatedCanonical.normativeSources.length > 0
      && generatedCanonical.normativeSources.every((source) => Boolean(source.label && source.id))
      && generatedCanonical.referenceSources.length > 0
      && generatedCanonical.sourceClassification
      && generatedCanonical.sourceNotes.length > 0
      && qaEvidencePassed(generatedCanonical.structuralQa)
      && qaEvidencePassed(generatedCanonical.semanticQa)
      && qaEvidencePassed(generatedCanonical.deterministicQa)
      && qaEvidencePassed(generatedCanonical.visualQa)
      && generatedCanonical.visualQa.renderer
      && qaEvidencePassed(generatedCanonical.runtimeParityQa)
      && generatedCanonical.runtimeParityQa.comparison === "byte-exact",
  );
}
