import fs from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");
const manifest = fs.readFileSync(path.join(root, "manifest/manifest.xml"), "utf8");
const commandsSource = fs.readFileSync(path.join(root, "src/commands/commands.ts"), "utf8");
const dialogSource = fs.readFileSync(path.join(root, "src/commands/dialog.ts"), "utf8");
const appSource = fs.readFileSync(path.join(root, "src/taskpane/App.tsx"), "utf8");

function manifestFunctionNames(): string[] {
  return [...manifest.matchAll(/<FunctionName>([^<]+)<\/FunctionName>/g)].map((match) => match[1]);
}

function commandForControl(controlId: string): string | undefined {
  const control = manifest.match(
    new RegExp(`<(?:Control|Item)[^>]+id="${controlId}"[\\s\\S]*?<\\/(?:Control|Item)>`, "m"),
  )?.[0];
  return control?.match(/<FunctionName>([^<]+)<\/FunctionName>/)?.[1];
}

describe("Ribbon command registration and routing", () => {
  it("has an implementation for every manifest FunctionName", () => {
    const names = manifestFunctionNames();
    expect(names.length).toBeGreaterThan(0);

    for (const name of names) {
      expect(commandsSource).toMatch(new RegExp(`g\\.${name}\\s*=`));
      expect(commandsSource).not.toMatch(new RegExp(`g\\.${name}\\s*=\\s*[^\\n]*Not implemented`));
    }
  });

  it.each([
    ["ItemCreateCongVan", "createCongVan"],
    ["ItemCreateToTrinh", "createToTrinh"],
    ["ItemCreateBaoCao", "createBaoCao"],
    ["ItemCreateThongBao", "createThongBao"],
    ["ItemCreateQuyetDinh", "createQuyetDinh"],
    ["ItemCreateBienBan", "createBienBan"],
    ["ItemCreateKeHoach", "createKeHoach"],
    ["ItemCreateGiayMoi", "createGiayMoi"],
    ["ItemCreateGiayDeNghi", "createGiayDeNghi"],
    ["SelectTemplateButton", "openTaskpaneTemplates"],
    ["SmartDraftingButton", "openTaskpaneAiDraft"],
    ["DocInfoButton", "openTaskpaneInfo"],
    ["RefineRewriteButton", "refineRewriteCmd"],
    ["RefineToneButton", "refineToneCmd"],
    ["RefineShortenButton", "refineShortenCmd"],
    ["RefineExpandButton", "refineExpandCmd"],
    ["RefineTermsButton", "refineTermsCmd"],
    ["CheckSpellingButton", "openTaskpaneSpellcheck"],
    ["CheckFormatButton", "openTaskpaneFormatCheck"],
    ["CheckContentButton", "openTaskpaneContentCheck"],
    ["QuickStandardizeButton", "run1ClickStandardize"],
    ["TemplateLibraryButton", "openTemplateLibraryDialog"],
    ["SaveToSystemButton", "saveDocumentToSystemCmd"],
    ["OpenWebAppButton", "openWebAppCmd"],
    ["SettingsButton", "openTaskpaneSettings"],
  ])("maps %s to %s", (controlId, expectedFunction) => {
    expect(commandForControl(controlId)).toBe(expectedFunction);
  });

  it("organizes Ribbon into 4 groups under Văn bản và Thể chế", () => {
    const customTab = manifest.match(/<CustomTab id="TabTVCI">[\s\S]*?<\/CustomTab>/)?.[0];
    expect(customTab).toBeDefined();
    expect(manifest).toContain('<bt:String id="Tab.Label" DefaultValue="Văn bản và Thể chế"/>');
    expect([...customTab!.matchAll(/<Group id="([^"]+)"/g)].map((m) => m[1])).toEqual([
      "GroupDrafting",
      "GroupRefine",
      "GroupCheck",
      "GroupManage",
    ]);
    expect(manifest).toContain('<bt:String id="DraftingGroup.Label" DefaultValue="Soạn thảo"/>');
    expect(manifest).toContain('<bt:String id="RefineGroup.Label" DefaultValue="Hiệu chỉnh"/>');
    expect(manifest).toContain('<bt:String id="CheckGroup.Label" DefaultValue="Kiểm tra"/>');
    expect(manifest).toContain('<bt:String id="ManageGroup.Label" DefaultValue="Quản lý"/>');
  });

  it("lists all 9 administrative document types in CreateDocMenu", () => {
    const menu = manifest.match(/<Control[^>]+id="CreateDocMenu"[\s\S]*?<\/Control>/)?.[0];
    expect(menu).toBeDefined();
    expect([...menu!.matchAll(/<Item id="([^"]+)"/g)].map((m) => m[1])).toEqual([
      "ItemCreateCongVan",
      "ItemCreateToTrinh",
      "ItemCreateBaoCao",
      "ItemCreateThongBao",
      "ItemCreateQuyetDinh",
      "ItemCreateBienBan",
      "ItemCreateKeHoach",
      "ItemCreateGiayMoi",
      "ItemCreateGiayDeNghi",
    ]);
  });

  it("keeps TaskPaneApp manifest structure and dialog fallback support", () => {
    expect(manifest).not.toContain('<Action xsi:type="ShowTaskpane">');
    expect(manifest).toContain("<DefaultSettings><SourceLocation");
    expect(dialogSource).toContain("displayDialogAsync");
    expect(appSource).toContain("<AiTaskpaneView");
    expect(appSource).toContain("<TemplateFormModal");
  });

  it("does not hardcode personal names or unit defaults inside commands.ts", () => {
    expect(commandsSource).not.toContain("Nguyễn");
    expect(commandsSource).not.toContain("'IEMM'");
    expect(commandsSource).not.toContain("'NĐ30_TVCI'");
  });
});
