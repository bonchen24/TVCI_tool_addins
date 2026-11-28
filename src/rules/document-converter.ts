import { detectDocumentContext, removeTones, type AutoDetectResult } from "./auto-detect.service";
import { isOfficialTemplateVerified, isTemplateSelectable, type TemplateRecord } from "../templates/library";

export interface ExtractedConversionField {
  key: string;
  label: string;
  value: string;
  uncertain: boolean;
}

export interface DocumentConversionPlan {
  detection: AutoDetectResult;
  suggestedTemplates: TemplateRecord[];
  selectedTemplateId: string;
  fields: ExtractedConversionField[];
  bodyContent: string;
}

function extractFirstMatch(lines: string[], regex: RegExp): string {
  for (const line of lines) {
    const match = regex.exec(line.trim());
    if (match) return (match[1] ?? match[0]).trim();
  }
  return "";
}

export function analyzeExistingDocumentForConversion(
  paragraphs: string[],
  templates: TemplateRecord[],
): DocumentConversionPlan {
  const cleanLines = paragraphs.map((p) => p.trim()).filter(Boolean);
  const detection = detectDocumentContext(cleanLines);

  const selectable = templates.filter((t) => isTemplateSelectable(t) && isOfficialTemplateVerified(t));
  const normDocType = removeTones(detection.documentType);

  const ranked = [...selectable].sort((a, b) => {
    const aScore =
      (a.organization === detection.detectedOrg ? 4 : 0) +
      (removeTones(a.documentType).includes(normDocType) || normDocType.includes(removeTones(a.documentType)) ? 3 : 0);
    const bScore =
      (b.organization === detection.detectedOrg ? 4 : 0) +
      (removeTones(b.documentType).includes(normDocType) || normDocType.includes(removeTones(b.documentType)) ? 3 : 0);
    return bScore - aScore;
  });

  const headerSlice = cleanLines.slice(0, 18);
  const tailSlice = cleanLines.slice(-10);

  const symbolValue = extractFirstMatch(headerSlice, /^Số\s*:\s*(.+)$/iu);
  const dateLine = extractFirstMatch(headerSlice, /^(?:.*,\s*)?(ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+\d{4})$/iu);
  const localityLine = extractFirstMatch(headerSlice, /^([^,]+),\s*ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+\d{4}$/iu);
  const subjectValue = extractFirstMatch(headerSlice, /^(?:V\/v|Về việc)\s*:?\s*(.+)$/iu);
  const addresseeValue = extractFirstMatch(headerSlice, /^Kính\s+gửi\s*:\s*(.+)$/iu);

  const recipientsIdx = cleanLines.findIndex((line) => /^Nơi\s+nhận\s*:?/iu.test(line));
  const recipientsValue =
    recipientsIdx >= 0
      ? cleanLines.slice(recipientsIdx + 1, Math.min(cleanLines.length, recipientsIdx + 5)).join("\n")
      : "";

  const signerTitle = extractFirstMatch(
    tailSlice,
    /^(GIÁM ĐỐC|PHÓ GIÁM ĐỐC|VIỆN TRƯỞNG|PHÓ VIỆN TRƯỞNG|CHỦ TỊCH|TRƯỞNG PHÒNG|KT\.\s*[^\n]+|TM\.\s*[^\n]+)$/iu,
  );

  // Body content: skip header lines (up to subject/addressee) and tail lines (recipients/signer)
  const bodyStart = Math.max(
    0,
    cleanLines.findIndex((line) => /^(?:Kính\s+gửi|V\/v|Về việc|Căn\s+cứ|Xét\s+)/iu.test(line)),
  );
  const bodyEnd = recipientsIdx > bodyStart ? recipientsIdx : cleanLines.length;
  const bodyContent = cleanLines.slice(bodyStart > 0 ? bodyStart : Math.min(4, cleanLines.length), bodyEnd).join("\n\n");

  const fields: ExtractedConversionField[] = [
    { key: "SO_KY_HIEU", label: "Số và ký hiệu", value: symbolValue, uncertain: !symbolValue },
    { key: "DIA_DANH", label: "Địa danh", value: localityLine, uncertain: !localityLine },
    { key: "NGAY_BAN_HANH", label: "Ngày ban hành", value: dateLine, uncertain: !dateLine },
    { key: "TRICH_YEU", label: "Trích yếu nội dung", value: subjectValue, uncertain: !subjectValue },
    { key: "KINH_GUI", label: "Kính gửi", value: addresseeValue, uncertain: !addresseeValue },
    { key: "NOI_NHAN", label: "Nơi nhận", value: recipientsValue, uncertain: !recipientsValue },
    { key: "CHUC_VU_NGUOI_KY", label: "Chức danh người ký", value: signerTitle, uncertain: !signerTitle },
    { key: "NOI_DUNG_CHINH", label: "Nội dung chính", value: bodyContent, uncertain: !bodyContent },
  ];

  return {
    detection,
    suggestedTemplates: ranked.slice(0, 8),
    selectedTemplateId: ranked[0]?.id ?? "",
    fields,
    bodyContent,
  };
}
