import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { A4DocumentPreview } from "../../src/taskpane/components/A4DocumentPreview";
import type { TemplateRecord } from "../../src/templates/library";
import { getTemplateFormSchemaByDocumentType, type TemplateFormValues } from "../../src/templates/form-schema";

const template: TemplateRecord = {
  id: "iemm-cong-van-preview-test",
  name: "Công văn IEMM kiểm thử",
  organization: "IEMM",
  department: "",
  documentType: "Công văn",
  keywords: [],
  source: { kind: "user", storageId: "a4-preview-test" },
  version: "1",
  status: "active",
};

function renderPreview(values: TemplateFormValues = {}, documentType = template.documentType || ""): string {
  const activeTemplate = { ...template, documentType };
  return renderToStaticMarkup(
    <A4DocumentPreview
      template={activeTemplate}
      schema={getTemplateFormSchemaByDocumentType(documentType)}
      values={values}
    />,
  );
}

describe("A4DocumentPreview canonical page frame", () => {
  it("uses A4 dimensions and canonical page margins", () => {
    const markup = renderPreview();

    expect(markup).toContain("width:210mm");
    expect(markup).toContain("min-height:297mm");
    expect(markup).toContain("padding:20mm 15mm 20mm 30mm");
    expect(markup).toContain("box-sizing:border-box");
  });

  it("keeps zoomed paper in the scroll layout without changing its page geometry", () => {
    const markup = renderPreview();

    expect(markup).toContain("overflow-x:auto");
    expect(markup).toContain("overflow-y:auto");
    expect(markup).toContain("zoom:0.75");
    expect(markup).toContain("box-sizing:border-box;margin:0 auto");
    expect(markup).not.toContain("transform:scale(0.75)");
    expect(markup).not.toMatch(/margin-bottom:-\d/);
  });

  it("renders common header geometry and leaves unverified data neutral", () => {
    const markup = renderPreview();

    expect(markup).toContain("grid-template-columns:1fr 1fr");
    expect(markup).toContain("{CƠ QUAN CHỦ QUẢN}");
    expect(markup).not.toContain("TẬP ĐOÀN CÔNG NGHIỆP THAN - KHOÁNG SẢN VIỆT NAM");
    expect(markup).toContain("VIỆN CƠ KHÍ NĂNG LƯỢNG VÀ MỎ - VINACOMIN");
    expect(markup).toContain("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM");
    expect(markup).toContain("Độc lập - Tự do - Hạnh phúc");
    expect(markup).toContain("{ĐỊA DANH}, ngày ... tháng ... năm ...");
    expect(markup).not.toContain("Hà Nội, ngày");
    expect(markup).toContain("{SỐ/KÝ HIỆU VĂN BẢN}");
    expect(markup).not.toContain("Số: .../TVCI");
    expect(markup).toContain("{CHỨC VỤ NGƯỜI KÝ}");
    expect(markup).not.toContain("VIỆN TRƯỞNG");
    expect(markup).toContain("width:40%");
    expect(markup).toContain("border-bottom:1px solid #000");
    expect(markup).toContain('title="Thu nhỏ"');
    expect(markup).toContain('title="Phóng to"');
  });

  it("keeps explicitly supplied document symbols and signer roles", () => {
    const markup = renderPreview({
      SO_KY_HIEU: "12/QĐ-IEMM",
      CHUC_VU_NGUOI_KY: "PHÓ VIỆN TRƯỞNG",
    });

    expect(markup).toContain("Số: 12/QĐ-IEMM");
    expect(markup).toContain("PHÓ VIỆN TRƯỞNG");
    expect(markup).not.toContain("{SỐ/KÝ HIỆU VĂN BẢN}");
    expect(markup).not.toContain("{CHỨC VỤ NGƯỜI KÝ}");
  });

  it("renders minutes chair and secretary names in separate signature roles", () => {
    const markup = renderPreview({
      CHU_TRI: "Nguyễn Văn A",
      THU_KY: "Trần Thị B",
      NGUOI_KY: "Người ký chung không dùng",
      HO_TEN_CHU_TRI: "Phạm Văn D",
      HO_TEN_THU_KY: "Hoàng Thị E",
    }, "Biên bản");

    expect(markup).toContain("Chủ trì:</strong> Nguyễn Văn A");
    expect(markup).toContain("Thư ký:</strong> Trần Thị B");
    expect(markup).toContain("CHỦ TRÌ");
    expect(markup).toContain("THƯ KÝ");
    expect(markup).toContain("Phạm Văn D");
    expect(markup).toContain("Hoàng Thị E");
    expect(markup).not.toContain("Người ký chung không dùng");
    expect(markup).not.toContain("Nơi nhận:");
    expect(markup).not.toContain("Như trên;");
    expect(markup.split("Phạm Văn D")).toHaveLength(2);
    expect(markup.split("Hoàng Thị E")).toHaveLength(2);
  });

  it("uses Công văn Kính gửi and Nơi nhận independently", () => {
    const markup = renderPreview({
      KINH_GUI: "Bộ Công Thương",
      NOI_NHAN: "Phòng Kỹ thuật",
    });
    const footer = markup.slice(markup.lastIndexOf("Nơi nhận:"));

    expect(markup).toContain("Kính gửi: Bộ Công Thương");
    expect(footer).toContain("Phòng Kỹ thuật");
    expect(footer).not.toContain("Bộ Công Thương");
  });

  it("does not invent minutes signer names when role name fields are empty", () => {
    const markup = renderPreview({
      CHU_TRI: "Nguyễn Văn A",
      THU_KY: "Trần Thị B",
      NGUOI_KY: "Người ký chung không dùng",
    }, "Biên bản");

    expect(markup).not.toContain("Người ký chung không dùng");
    expect(markup).not.toContain("(Ký và ghi rõ họ tên)");
    expect(markup).not.toContain("VIỆN TRƯỞNG");
  });
});
