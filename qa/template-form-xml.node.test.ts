import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { TEMPLATE_CATALOG } from "../src/templates/catalog.ts";
import { getTemplateFormSchema } from "../src/templates/form-schema.ts";

const require = createRequire(import.meta.url);
const AdmZip = require("adm-zip");

test("core DOCX packages expose schema Content Controls and preserve layout controls", () => {
  const core = TEMPLATE_CATALOG.filter((item) => ["IEMM", "TVCI", "DANG"].includes(item.organization));
  for (const template of core) {
    if (template.source.kind !== "bundled") continue;
    const filePath = path.resolve(template.source.path.slice(1));
    assert.equal(fs.existsSync(filePath), true, filePath);
    const zip = new AdmZip(filePath);
    const xml = zip.getEntries()
      .filter((entry: { entryName: string }) => entry.entryName.startsWith("word/") && entry.entryName.endsWith(".xml"))
      .map((entry: { getData: () => Buffer }) => entry.getData().toString("utf8"))
      .join("\n");
    const schema = getTemplateFormSchema(template);
    assert.ok(schema, template.id);
    const isGeneratedCanonical = template.verification?.canonicalSource?.kind === "generated-canonical";
    const tags = [...xml.matchAll(/<w:tag w:val="([^"]+)"/g)].map((match) => match[1]);
    if (!isGeneratedCanonical && tags.length > 0) {
      for (const field of schema.fields.filter((field) => field.wordTarget === "content-control")) {
        if (template.documentType === "Thông báo" && field.tag === "TRICH_YEU") continue;
        assert.ok(tags.filter((tag) => tag === field.tag).length >= 1, `${template.id} missing ${field.tag}`);
      }
      if (template.id === "iemm-bb-001") {
        const conclusionTag = xml.indexOf('<w:tag w:val="KET_LUAN"');
        const recipientsBlock = xml.indexOf("Nơi nhận:");
        assert.match(xml, /<w:t(?:\s[^>]*)?>KẾT LUẬN<\/w:t>/, "Biên bản needs a visible conclusion heading");
        assert.ok(conclusionTag >= 0 && recipientsBlock > conclusionTag, "KET_LUAN must appear before the recipient/signature block");
        assert.match(xml, /<w:tag w:val="KET_LUAN"[\s\S]*?<w:t(?:\s[^>]*)?>\[Tiếp tục nội dung, căn cứ, thời hạn hoặc trách nhiệm thực hiện\]<\/w:t>/);
      }
    } else {
      assert.match(xml, /\{[A-Z0-9_]+\}/, `${template.id} must retain token placeholders`);
    }
    assert.match(xml, /<w:body>/, `${template.id} must retain a valid document body`);
  }
});
