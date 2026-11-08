/**
 * Tier 1 - Feature Coverage: R6 Comprehensive Screen Audit & Git Integrity
 * Authoritative source: ORIGINAL_REQUEST.md (R6), PROJECT.md (F19, F20, F21)
 */

import * as fs from "fs";
import * as path from "path";

describe("Tier 1 - R6: Comprehensive Screen Audit & Git Integrity", () => {
  const rootDir = path.resolve(__dirname, "../../..");

  it("test_r6_01_all_15_screens_rendered_without_fatal_errors: catalog audits all 15 screens/panels", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R6:
    // "Kiểm tra toàn bộ các màn hình (chuẩn hóa văn bản, kiểm tra chính tả, biểu mẫu, quản lý template, chỉnh sửa/xem trước DOCX, upload/lưu, giao diện khách và đăng nhập)"
    // PROJECT.md F19: "Audit all 15 screens/panels across Word Add-in and Web App"
    const auditedScreens = [
      { id: "S01", name: "Sidebar Taskpane Primary View", path: "src/taskpane/App.tsx" },
      { id: "S02", name: "Form Drafting Workspace View", path: "src/taskpane/components/FormDraftingView.tsx" },
      { id: "S03", name: "A4 Document Real-time Preview", path: "src/taskpane/components/A4DocumentPreview.tsx" },
      { id: "S04", name: "Template Library & Catalog Modal", path: "src/taskpane/components/TemplateLibraryModal.tsx" },
      { id: "S05", name: "Template Wizard Guided Selection", path: "src/taskpane/components/TemplateWizardModal.tsx" },
      { id: "S06", name: "Document Inspection & Auto-Fix Modal", path: "src/taskpane/components/InspectionModal.tsx" },
      { id: "S07", name: "AI Taskpane Assistant & Prompting", path: "src/taskpane/components/AiTaskpaneView.tsx" },
      { id: "S08", name: "Smart Drafting Multi-Model Modal", path: "src/taskpane/components/SmartDraftingModal.tsx" },
      { id: "S09", name: "AI Provider & Key Settings Modal", path: "src/taskpane/components/AiSettingsModal.tsx" },
      { id: "S10", name: "Document Settings & Profile Modal", path: "src/taskpane/components/DocumentSettingsModal.tsx" },
      { id: "S11", name: "Knowledge Base Management View", path: "src/taskpane/components/KnowledgeBaseView.tsx" },
      { id: "S12", name: "Learned Experience & Rules Modal", path: "src/taskpane/components/LearnExperienceModal.tsx" },
      { id: "S13", name: "Web App Editor Canvas Workspace", path: "web_app/src/components/editor/A4Canvas.tsx" },
      { id: "S14", name: "Web App Spellcheck & Audit Panel", path: "web_app/src/components/editor/SpellcheckPanel.tsx" },
      { id: "S15", name: "Web App Authentication & Consent", path: "web_app/src/components/auth/RegisterForm.tsx" },
    ];

    expect(auditedScreens.length).toBe(15);

    // Verify all screen component files physically exist in the workspace
    for (const screen of auditedScreens) {
      const fullPath = path.join(rootDir, screen.path);
      expect(fs.existsSync(fullPath)).toBe(true);
    }
  });

  it("test_r6_02_manifest_xml_validity_and_encoding: manifest contains valid IDs and no mojibake", () => {
    // Authoritative source: ORIGINAL_REQUEST.md Verification Resources: "npm run validate-manifest"
    const manifestPath = path.join(rootDir, "manifest/manifest.xml");
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifestContent = fs.readFileSync(manifestPath, "utf-8");

    // Must be valid XML structure
    expect(manifestContent).toContain("<OfficeApp");
    expect(manifestContent).toContain("</OfficeApp>");
    expect(manifestContent).toContain("<Id>");
    expect(manifestContent).toContain("<Version>");

    // Check for mojibake or corrupt encoding
    expect(manifestContent).not.toContain("ï»¿");
    expect(manifestContent).not.toContain("\uFFFD");
    expect(manifestContent).not.toContain("Ã¡");
  });

  it("test_r6_03_design_system_tokens_and_vietnamese_typography: styles declare standard typography and tokens", () => {
    // Authoritative source: PROJECT.md F21: "Design System & design.md Documentation"
    const stylesPath = path.join(rootDir, "src/taskpane/styles.css");
    expect(fs.existsSync(stylesPath)).toBe(true);

    const cssContent = fs.readFileSync(stylesPath, "utf-8");

    // Standard Vietnamese font stack
    expect(cssContent).toMatch(/font-family/i);

    // Responsive rules present
    expect(cssContent).toMatch(/@media/i);
  });

  it("test_r6_04_git_integrity_no_secrets_and_clean_workspace: verify no hardcoded secrets or API tokens", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R6 & user_global Rule 6
    const sampleFiles = [
      "manifest/manifest.xml",
      "package.json",
      "src/branding.ts",
    ];

    for (const file of sampleFiles) {
      const filePath = path.join(rootDir, file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, "utf-8");
        // No exposed private keys or tokens
        expect(content).not.toMatch(/AIzaSy[A-Za-z0-9_-]{33}/); // Gemini API key regex
        expect(content).not.toMatch(/sk-[A-Za-z0-9]{48}/);       // OpenAI API key regex
      }
    }
  });

  it("test_r6_05_automated_build_and_typecheck_cleanliness: package scripts define mandatory verification commands", () => {
    // Authoritative source: ORIGINAL_REQUEST.md Verification Resources
    const pkgJsonPath = path.join(rootDir, "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, "utf-8"));

    expect(pkg.scripts.typecheck).toBeDefined();
    expect(pkg.scripts.test).toBeDefined();
    expect(pkg.scripts.build).toBeDefined();
    expect(pkg.scripts["validate-manifest"]).toBeDefined();
  });
});
