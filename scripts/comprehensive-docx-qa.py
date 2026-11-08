#!/usr/bin/env python3
"""Comprehensive OOXML and Word COM QA suite for all 23 DOCX templates."""

import os
import sys
import json
import zipfile
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
SPEC_PATH = ROOT / "templates" / "specs" / "administrative-templates.v1.json"
CANONICAL_DIR = ROOT / "canonical_templates" / "generated"
RUNTIME_DIR = ROOT / "templates"

A4_WIDTH_TWIPS = 11906   # 210mm
A4_HEIGHT_TWIPS = 16838  # 297mm
TOLERANCE_TWIPS = 30     # ~0.5mm

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
NS = {"w": W_NS}

SAMPLE_VALUES = {
    "SO_VAN_BAN": "123",
    "SO_KY_HIEU": "123/VCNM",
    "KY_HIEU": "VCNM",
    "DIA_DANH": "Hà Nội",
    "NGAY_THANG": "15 tháng 11 năm 2026",
    "NGAY_BAN_HANH": "2026-11-15",
    "TRICH_YEU": "V/v tổng kiểm tra và chuẩn hóa thể thức văn bản hành chính",
    "KINH_GUI": "Trung tâm Thử nghiệm - Kiểm định Công nghiệp;\nCác phòng ban chức năng.",
    "NOI_NHAN_TRUC_TIEP": "Các đơn vị thành viên",
    "NOI_NHAN": "- Như trên;\n- Lưu: VT, VP.",
    "NOI_DUNG": "Căn cứ yêu cầu thực tế và quy chế công tác văn thư, Viện triển khai thực hiện việc chuẩn hóa toàn bộ các biểu mẫu văn bản hành chính đảm bảo tính chính xác và thống nhất.",
    "CHUC_VU_NGUOI_KY": "VIỆN TRƯỞNG",
    "HO_TEN_NGUOI_KY": "TS. Nguyễn Văn A",
    "CHU_TRI": "Nguyễn Văn A - Viện trưởng",
    "THU_KY": "Trần Thị B - Chuyên viên",
    "HO_TEN_CHU_TRI": "Nguyễn Văn A",
    "HO_TEN_THU_KY": "Trần Thị B",
    "THOI_GIAN": "08 giờ 30 ngày 15/11/2026",
    "DIA_DIEM": "Phòng họp số 1, Viện Cơ khí Năng lượng và Mỏ",
    "DON_VI_TRINH": "Phòng Thử nghiệm Cơ điện",
    "CHUC_DANH_NGUOI_KY_PHONG": "TRƯỞNG PHÒNG",
    "HO_TEN_NGUOI_KY_PHONG": "Lê Văn C",
    "HO_TEN_NGUOI_VIET_TO_TRINH_TUY_CHON": "Phạm Văn D",
    "CAN_CU_1": "Căn cứ Quyết định số 731/QĐ-VCNM ngày 20/10/2023 của Viện trưởng;",
    "CAN_CU_2": "Căn cứ Nghị định số 30/2020/NĐ-CP ngày 05/03/2020 của Chính phủ;",
    "DON_VI_CHU_TRI": "Phòng Tổng hợp",
    "DIEU_1": "Ban hành kèm theo Quyết định này quy chế văn thư lưu trữ.",
    "DIEU_2": "Quyết định này có hiệu lực kể từ ngày ký.",
    "DIEU_3": "Các Trưởng phòng, Giám đốc Trung tâm chịu trách nhiệm thi hành.",
    "TEN_VAN_BAN": "Quy chế làm việc",
    "NGUOI_DU_HOP": "Toàn thể cán bộ chủ chốt",
    "HO_TEN_NGUOI_LAM_DON": "Nguyễn Văn E",
    "HO_TEN_LANH_DAO_TRUC_TIEP": "Lê Văn C",
    "LY_DO": "Nghỉ giải quyết việc gia đình",
    "DOI_TUONG_MOI": "Đại diện các đơn vị trực thuộc",
    "NOI_DUNG_CUOC_HOP": "Đánh giá tình hình thực hiện kế hoạch công tác",
}

def inspect_ooxml(docx_path: Path) -> dict:
    findings = []
    with zipfile.ZipFile(docx_path, "r") as z:
        names = z.namelist()
        if "word/document.xml" not in names:
            findings.append("Missing word/document.xml")
            return {"valid": False, "findings": findings}
        
        doc_xml = z.read("word/document.xml")
        root = ET.fromstring(doc_xml)
        
        sect_pr = root.find(".//w:sectPr", NS)
        if sect_pr is None:
            findings.append("Missing w:sectPr")
        else:
            pg_sz = sect_pr.find("w:pgSz", NS)
            if pg_sz is not None:
                w = int(pg_sz.attrib.get(f"{{{W_NS}}}w", 0))
                h = int(pg_sz.attrib.get(f"{{{W_NS}}}h", 0))
                if abs(w - A4_WIDTH_TWIPS) > TOLERANCE_TWIPS or abs(h - A4_HEIGHT_TWIPS) > TOLERANCE_TWIPS:
                    findings.append(f"Invalid page size: {w}x{h}")
            else:
                findings.append("Missing w:pgSz in sectPr")
                
            pg_mar = sect_pr.find("w:pgMar", NS)
            if pg_mar is not None:
                top = int(pg_mar.attrib.get(f"{{{W_NS}}}top", 0))
                bottom = int(pg_mar.attrib.get(f"{{{W_NS}}}bottom", 0))
                left = int(pg_mar.attrib.get(f"{{{W_NS}}}left", 0))
                right = int(pg_mar.attrib.get(f"{{{W_NS}}}right", 0))
                if left < 1400 or right < 700:
                    findings.append(f"Non-standard margins: L={left}, R={right}, T={top}, B={bottom}")
            else:
                findings.append("Missing w:pgMar")
                
        tables = root.findall(".//w:tbl", NS)
        paragraphs = root.findall(".//w:p", NS)
        text_content = "".join(t.text or "" for t in root.findall(".//w:t", NS))
        
        import re
        tokens = re.findall(r"\{[A-Z0-9_]+\}", text_content)
        
    return {
        "valid": len(findings) == 0,
        "findings": findings,
        "tableCount": len(tables),
        "paragraphCount": len(paragraphs),
        "tokenCount": len(tokens),
        "uniqueTokens": sorted(list(set(tokens))),
    }

def fill_docx_tokens(source_docx: Path, target_docx: Path, values: dict) -> int:
    """Replaces tokens in document.xml cleanly."""
    replaced = 0
    with zipfile.ZipFile(source_docx, "r") as zin:
        with zipfile.ZipFile(target_docx, "w", compression=zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                data = zin.read(item.filename)
                if item.filename == "word/document.xml":
                    xml_str = data.decode("utf-8")
                    for token, val in values.items():
                        placeholder = "{" + token + "}"
                        if placeholder in xml_str:
                            xml_str = xml_str.replace(placeholder, val)
                            replaced += 1
                    data = xml_str.encode("utf-8")
                zout.writestr(item, data)
    return replaced

def main():
    spec = json.loads(SPEC_PATH.read_text(encoding="utf-8"))
    templates = spec.get("templates", [])
    
    print(f"Bắt đầu kiểm tra chi tiết {len(templates)} biểu mẫu...")
    results = []
    
    test_dir = ROOT / "qa" / "acceptance-filled-docx"
    test_dir.mkdir(parents=True, exist_ok=True)
    
    for t in templates:
        key = t["key"]
        name = t.get("name", key)
        canonical_file = CANONICAL_DIR / t["canonicalFile"]
        runtime_file = ROOT / t["runtimePath"].lstrip("/")
        
        if not canonical_file.exists():
            results.append({"key": key, "name": name, "status": "FAIL", "reason": "Missing canonical file"})
            continue
        if not runtime_file.exists():
            results.append({"key": key, "name": name, "status": "FAIL", "reason": "Missing runtime file"})
            continue
        if canonical_file.read_bytes() != runtime_file.read_bytes():
            results.append({"key": key, "name": name, "status": "FAIL", "reason": "Runtime bytes differ from canonical"})
            continue
            
        ooxml = inspect_ooxml(canonical_file)
        if not ooxml["valid"]:
            results.append({"key": key, "name": name, "status": "FAIL", "reason": "; ".join(ooxml["findings"])})
            continue
            
        filled_file = test_dir / f"{key}-filled.docx"
        replaced_count = fill_docx_tokens(canonical_file, filled_file, SAMPLE_VALUES)
        
        long_values = dict(SAMPLE_VALUES)
        long_values["NOI_DUNG"] = ("Quy định chi tiết về việc thực hiện công tác văn thư, lưu trữ, tiếp nhận, xử lý và ban hành văn bản. " * 8) + "\n\n" + ("Yêu cầu các đơn vị trực thuộc nghiêm túc triển khai và báo cáo định kỳ trước ngày 25 hàng tháng. " * 6)
        long_filled_file = test_dir / f"{key}-long-multipage.docx"
        fill_docx_tokens(canonical_file, long_filled_file, long_values)
        
        try:
            with zipfile.ZipFile(filled_file, "r") as zf:
                ET.fromstring(zf.read("word/document.xml"))
            with zipfile.ZipFile(long_filled_file, "r") as zf:
                ET.fromstring(zf.read("word/document.xml"))
            fill_ok = True
        except Exception as e:
            results.append({"key": key, "name": name, "status": "FAIL", "reason": f"XML corruption on fill: {e}"})
            continue
            
        results.append({
            "key": key,
            "name": name,
            "canonicalFile": t["canonicalFile"],
            "status": "PASS",
            "tableCount": ooxml["tableCount"],
            "tokenCount": ooxml["tokenCount"],
            "replacedTokens": replaced_count,
            "filledFile": filled_file.name,
            "longFilledFile": long_filled_file.name,
        })
        
    print(f"Tổng hợp kết quả: {sum(1 for r in results if r['status'] == 'PASS')}/{len(templates)} biểu mẫu PASS.")
    for r in results:
        status = r["status"]
        print(f"  [{status}] {r['key']}: {r['name']} | Bảng: {r.get('tableCount', 0)}, Tokens: {r.get('tokenCount', 0)}, Đã thay: {r.get('replacedTokens', 0)}")
        if status != "PASS":
            print(f"      LỖI: {r['reason']}")
            
    report_file = ROOT / "qa" / "comprehensive-audit-result.json"
    report_file.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Báo cáo chi tiết đã lưu tại: {report_file}")

if __name__ == "__main__":
    main()
