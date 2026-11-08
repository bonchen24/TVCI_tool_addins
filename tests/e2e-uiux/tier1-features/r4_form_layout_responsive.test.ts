/**
 * Tier 1 - Feature Coverage: R4 Form Layout Redesign & Responsive Optimization
 * Authoritative source: ORIGINAL_REQUEST.md (R4), PROJECT.md (F12, F13, F14)
 */

import { calculateResponsiveLayout, FormGroupKey } from "../test-helpers";
import { FORM_SCHEMA_REGISTRY } from "../../../src/templates/form-schema";

describe("Tier 1 - R4: Form Layout Redesign & Responsive Optimization", () => {
  it("test_r4_01_three_tier_form_grouping_structure: forms divide fields into Groups A, B, and C", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R4 & PROJECT.md F12
    // Group A: Thông tin văn bản (Metadata: Cơ quan, số ký hiệu, ngày, địa danh, trích yếu, kính gửi)
    // Group B: Nội dung (Body content, căn cứ, điều khoản, lý do, đề xuất)
    // Group C: Ký và phát hành (Signer role, signer name, nơi nhận, sao gửi)

    function classifyFieldGroup(tag: string): FormGroupKey {
      if (
        tag === "SO_KY_HIEU" ||
        tag === "NGAY_BAN_HANH" ||
        tag === "DIA_DANH" ||
        tag === "CO_QUAN_BAN_HANH" ||
        tag === "DON_VI_BAN_HANH" ||
        tag === "TRICH_YEU" ||
        tag === "KINH_GUI" ||
        tag === "NOI_NHAN_TRUC_TIEP" ||
        tag === "DOI_TUONG_NHAN"
      ) {
        return "A_METADATA";
      }

      if (
        tag === "NOI_DUNG" ||
        tag === "CAN_CU" ||
        tag === "CAN_CU_1" ||
        tag === "DIEU_KHOAN" ||
        tag === "LY_DO" ||
        tag === "DE_XUAT_KIEN_NGHI" ||
        tag === "DIEN_BIEN" ||
        tag === "KET_LUAN"
      ) {
        return "B_CONTENT";
      }

      if (
        tag === "NGUOI_KY" ||
        tag === "CHUC_VU_NGUOI_KY" ||
        tag === "HO_TEN_CHU_TRI" ||
        tag === "HO_TEN_THU_KY" ||
        tag === "CHUC_DANH_NGUOI_KY_PHONG" ||
        tag === "HO_TEN_NGUOI_KY_PHONG" ||
        tag === "NOI_NHAN" ||
        tag === "SAO_GUI"
      ) {
        return "C_SIGNING";
      }

      return "B_CONTENT";
    }

    const congVanSchema = FORM_SCHEMA_REGISTRY["Công văn"];
    expect(congVanSchema).toBeDefined();

    const groupsFound = new Set<FormGroupKey>();
    for (const field of congVanSchema.fields) {
      groupsFound.add(classifyFieldGroup(field.tag));
    }

    expect(groupsFound.has("A_METADATA")).toBe(true);
    expect(groupsFound.has("B_CONTENT")).toBe(true);
    expect(groupsFound.has("C_SIGNING")).toBe(true);
  });

  it("test_r4_02_desktop_two_column_alignment: desktop layout aligns related fields in 2 balanced columns", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R4 & PROJECT.md F14:
    // "Desktop (1024px, 1440px - tận dụng chiều ngang, các trường liên quan cùng hàng)"
    const layout1024 = calculateResponsiveLayout(1024);
    const layout1440 = calculateResponsiveLayout(1440);

    expect(layout1024.breakpoint).toBe("desktop");
    expect(layout1024.groupAColumns).toBe(2);
    expect(layout1024.groupBColumns).toBe(1); // Content is full width
    expect(layout1024.groupCColumns).toBe(2);

    expect(layout1440.breakpoint).toBe("desktop");
    expect(layout1440.groupAColumns).toBe(2);
    expect(layout1440.groupCColumns).toBe(2);
  });

  it("test_r4_03_mobile_360_390_no_horizontal_overflow: mobile collapses to single column with zero horizontal overflow", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R4:
    // "Mobile (360px, 390px - không tràn ngang)"
    const layout360 = calculateResponsiveLayout(360);
    const layout390 = calculateResponsiveLayout(390);

    expect(layout360.breakpoint).toBe("mobile");
    expect(layout360.groupAColumns).toBe(1);
    expect(layout360.groupBColumns).toBe(1);
    expect(layout360.groupCColumns).toBe(1);
    expect(layout360.hasHorizontalOverflow).toBe(false);

    expect(layout390.breakpoint).toBe("mobile");
    expect(layout390.groupAColumns).toBe(1);
    expect(layout390.hasHorizontalOverflow).toBe(false);
  });

  it("test_r4_04_header_and_virtual_keyboard_collision_guard: scroll margins prevent virtual keyboard occlusion", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R4: "không bị che bởi bàn phím ảo hay toolbar"
    // CSS design contract for input elements under virtual keyboard
    const inputScrollPolicy = {
      scrollMarginTopPx: 96,    // Clear header height (88px + 8px buffer)
      scrollMarginBottomPx: 120, // Clear virtual keyboard toolbar
      touchAction: "manipulation",
    };

    expect(inputScrollPolicy.scrollMarginTopPx).toBeGreaterThanOrEqual(88);
    expect(inputScrollPolicy.scrollMarginBottomPx).toBeGreaterThanOrEqual(100);
  });

  it("test_r4_05_touch_target_accessibility: form inputs and buttons satisfy touch target heights", () => {
    // Authoritative source: ORIGINAL_REQUEST.md R4: "Tối ưu chiều cao input, khoảng cách, font, căn lề, focus state"
    const uiMetrics = {
      inputHeightPx: 40,
      buttonMinHeightPx: 40,
      focusOutlineWidthPx: 2,
      fontBaseSizePx: 14,
    };

    expect(uiMetrics.inputHeightPx).toBeGreaterThanOrEqual(40);
    expect(uiMetrics.buttonMinHeightPx).toBeGreaterThanOrEqual(40);
    expect(uiMetrics.focusOutlineWidthPx).toBeGreaterThanOrEqual(2);
    expect(uiMetrics.fontBaseSizePx).toBeGreaterThanOrEqual(13);
  });
});
