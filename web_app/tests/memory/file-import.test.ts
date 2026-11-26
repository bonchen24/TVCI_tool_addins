// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { deflateSync } from 'node:zlib';
import { exportDocx } from '@/docx/exporter';
import { importMemoryUploadFile } from '@/utils/file-import';

function makeMinimalPdf(textLines: string[]): Uint8Array {
  const streamContent = `BT\n/F1 12 Tf\n72 720 Td\n${textLines.map((l) => `(${l}) Tj`).join('\nT*\n')}\nET`;
  const compressed = deflateSync(Buffer.from(streamContent, 'latin1'));
  const header = '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n2 0 obj << /Length ' + compressed.length + ' /Filter /FlateDecode >>\nstream\n';
  const footer = '\nendstream\nendobj\n%%EOF';
  return Buffer.concat([Buffer.from(header, 'latin1'), compressed, Buffer.from(footer, 'latin1')]);
}

describe('memory file upload & validation (.docx, .pdf, .txt, .md)', () => {
  it('imports a real generated DOCX as structured content for templates/documents and plain text for references', async () => {
    const docJson = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Nội dung mẫu TVCI kiểm định thiết bị mỏ.' }] }],
    };
    const docxUint8 = (await exportDocx(docJson, { title: 'Test.docx', outputType: 'uint8array' })) as Uint8Array;
    const docxFile = new File([Buffer.from(docxUint8)], 'Mau_cong_van_TVCI.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

    const asRef = await importMemoryUploadFile(docxFile, 'references');
    expect(asRef.title).toBe('Mau_cong_van_TVCI');
    expect(asRef.sourceFormat).toBe('docx');
    expect(String(asRef.content)).toContain('Nội dung mẫu TVCI kiểm định thiết bị mỏ.');

    const asTemplate = await importMemoryUploadFile(docxFile, 'templates');
    expect(asTemplate.sourceFormat).toBe('docx');
    expect(typeof asTemplate.content).toBe('object');
  });

  it('extracts text from compressed PDF streams and warns cleanly when scanned PDF has no text layer', async () => {
    const pdfBytes = makeMinimalPdf(['Bao cao ket qua thu nghiem TVCI', 'Model EURO-415CBG']);
    const pdfFile = new File([Buffer.from(pdfBytes)], 'Bao_cao_PDF.pdf', { type: 'application/pdf' });

    const parsed = await importMemoryUploadFile(pdfFile, 'references');
    expect(parsed.sourceFormat).toBe('pdf');
    expect(String(parsed.content)).toContain('Bao cao ket qua thu nghiem TVCI');
    expect(String(parsed.content)).toContain('Model EURO-415CBG');

    const scannedBytes = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Page >> endobj\n%%EOF', 'latin1');
    const scannedFile = new File([scannedBytes], 'Scan_khong_chu.pdf', { type: 'application/pdf' });
    const scanned = await importMemoryUploadFile(scannedFile, 'references');
    expect(scanned.warning).toMatch(/không có lớp văn bản|scan/i);
  });

  it('rejects unsupported file types, spoofed extensions, and files exceeding 5 MB', async () => {
    const exeFile = new File([Buffer.from('MZ...')], 'payload.exe', { type: 'application/octet-stream' });
    await expect(importMemoryUploadFile(exeFile, 'references')).rejects.toThrow(/Không hỗ trợ định dạng/i);

    const fakePdf = new File([Buffer.from('NOT A PDF')], 'fake.pdf', { type: 'application/pdf' });
    await expect(importMemoryUploadFile(fakePdf, 'references')).rejects.toThrow(/PDF không hợp lệ/i);

    const hugeFile = {
      name: 'huge.txt',
      size: 6 * 1024 * 1024,
      type: 'text/plain',
      text: async () => '',
      arrayBuffer: async () => new ArrayBuffer(0),
    } as unknown as File;
    await expect(importMemoryUploadFile(hugeFile, 'references')).rejects.toThrow(/5 MB/i);
  });
});
