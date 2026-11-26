import mammoth from 'mammoth';
import { importDocx } from '@/docx/importer';
import type { MemoryCategory } from '@/memory/types';

export const MAX_MEMORY_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_TEXT_UPLOAD_BYTES = 2 * 1024 * 1024;

export interface ImportedMemoryFile {
  title: string;
  content: unknown;
  sourceFormat: 'docx' | 'pdf' | 'text' | 'json';
  warning?: string;
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').trim().slice(0, 120) || 'Tài liệu nhập vào';
}

function hasMagicBytes(bytes: Uint8Array, prefix: number[]): boolean {
  if (bytes.length < prefix.length) return false;
  return prefix.every((byte, idx) => bytes[idx] === byte);
}

async function inflateFlateStream(rawStream: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream !== 'undefined') {
    for (const format of ['deflate', 'deflate-raw'] as const) {
      try {
        const ds = new DecompressionStream(format);
        const writer = ds.writable.getWriter();
        const copy = new Uint8Array(rawStream.byteLength);
        copy.set(rawStream);
        void writer.write(copy).then(() => writer.close()).catch(() => {});
        const buffer = await new Response(ds.readable).arrayBuffer();
        return new Uint8Array(buffer);
      } catch {
        // Try next compression framing
      }
    }
  }
  return null;
}

function decodePdfLiteralString(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\([0-7]{1,3})/g, (_, oct: string) => String.fromCharCode(parseInt(oct, 8)));
}

function extractPdfOperatorsText(decodedLatin1: string): string[] {
  const chunks: string[] = [];
  const tjMatches = decodedLatin1.matchAll(/\(([^()]*(?:\\.[^()]*)*)\)\s*Tj/g);
  for (const match of tjMatches) {
    const clean = decodePdfLiteralString(match[1]).trim();
    if (clean) chunks.push(clean);
  }
  const tjArrayMatches = decodedLatin1.matchAll(/\[([\s\S]*?)\]\s*TJ/g);
  for (const match of tjArrayMatches) {
    const innerStrings = [...match[1].matchAll(/\(([^()]*(?:\\.[^()]*)*)\)/g)]
      .map((m) => decodePdfLiteralString(m[1]))
      .join('');
    if (innerStrings.trim()) chunks.push(innerStrings.trim());
  }
  return chunks;
}

async function extractPdfText(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const extractedLines: string[] = [...extractPdfOperatorsText(latin1)];

  // Scan compressed/uncompressed PDF streams safely
  const streamRegex = /stream\r?\n/g;
  let match: RegExpExecArray | null;
  let streamCount = 0;
  while ((match = streamRegex.exec(latin1)) !== null && streamCount < 120) {
    streamCount += 1;
    const startIdx = match.index + match[0].length;
    const endIdx = latin1.indexOf('endstream', startIdx);
    if (endIdx < 0) break;
    let sliceEnd = endIdx;
    if (bytes[sliceEnd - 1] === 0x0a) sliceEnd -= 1;
    if (bytes[sliceEnd - 1] === 0x0d) sliceEnd -= 1;
    if (sliceEnd <= startIdx) continue;

    const dictHeader = latin1.slice(Math.max(0, match.index - 240), match.index);
    const slice = bytes.subarray(startIdx, sliceEnd);
    if (dictHeader.includes('/FlateDecode')) {
      const inflated = await inflateFlateStream(slice);
      if (inflated) {
        const streamText = new TextDecoder('latin1').decode(inflated);
        extractedLines.push(...extractPdfOperatorsText(streamText));
      }
    } else {
      const streamText = new TextDecoder('latin1').decode(slice);
      extractedLines.push(...extractPdfOperatorsText(streamText));
    }
  }

  return [...new Set(extractedLines)].join('\n').trim();
}

export async function importMemoryUploadFile(
  file: File,
  category: MemoryCategory
): Promise<ImportedMemoryFile> {
  const name = file.name || 'document';
  const ext = name.toLowerCase().split('.').pop() || '';
  const size = Number(file.size || 0);

  if (!['docx', 'pdf', 'txt', 'md', 'json'].includes(ext)) {
    throw new Error('Không hỗ trợ định dạng tệp này. Chỉ chấp nhận .docx, .pdf, .txt, .md hoặc .json.');
  }
  if (size > MAX_MEMORY_UPLOAD_BYTES) {
    throw new Error('Tệp vượt quá dung lượng tối đa 5 MB.');
  }
  if ((ext === 'txt' || ext === 'md' || ext === 'json') && size > MAX_TEXT_UPLOAD_BYTES) {
    throw new Error('Tệp văn bản vượt quá 2 MB.');
  }

  const title = stripExtension(name);
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (ext === 'docx') {
    // ZIP container magic bytes: 'PK'
    if (!hasMagicBytes(bytes, [0x50, 0x4b])) {
      throw new Error('Tệp DOCX không hợp lệ hoặc bị hỏng.');
    }
    if (category === 'documents' || category === 'templates') {
      const tiptapDoc = await importDocx(buffer);
      return { title, content: tiptapDoc, sourceFormat: 'docx' };
    }
    const mammothInput = typeof Buffer !== 'undefined'
      ? { buffer: Buffer.from(buffer) }
      : { arrayBuffer: buffer };
    const raw = await mammoth.extractRawText(mammothInput as Parameters<typeof mammoth.extractRawText>[0]);
    const text = (raw.value || '').trim();
    if (!text) {
      return {
        title,
        content: `[Tài liệu DOCX: ${name}]`,
        sourceFormat: 'docx',
        warning: 'Tệp DOCX không có nội dung văn bản thuần để trích xuất; vui lòng kiểm tra và bổ sung trước khi lưu.',
      };
    }
    return { title, content: text, sourceFormat: 'docx' };
  }

  if (ext === 'pdf') {
    // PDF header: '%PDF-'
    if (!hasMagicBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
      throw new Error('Tệp PDF không hợp lệ hoặc bị hỏng.');
    }
    if (category === 'templates') {
      throw new Error('Thư viện mẫu biểu mẫu yêu cầu tệp DOCX để giữ đúng thể thức A4.');
    }
    const text = await extractPdfText(buffer);
    if (!text) {
      return {
        title,
        content: `[Tệp PDF: ${name} — vui lòng bổ sung nội dung tóm tắt hoặc dán văn bản trích xuất]`,
        sourceFormat: 'pdf',
        warning: 'Tệp PDF dạng scan ảnh hoặc mã hóa phông chữ không có lớp văn bản thuần; hãy kiểm tra nội dung trước khi lưu.',
      };
    }
    if (category === 'documents') {
      return {
        title,
        content: {
          type: 'doc',
          content: text.split(/\r?\n/).filter(Boolean).map((line) => ({
            type: 'paragraph',
            content: [{ type: 'text', text: line }],
          })),
        },
        sourceFormat: 'pdf',
      };
    }
    return { title, content: text, sourceFormat: 'pdf' };
  }

  const text = new TextDecoder('utf-8').decode(bytes);
  if (ext === 'json') {
    const parsed = JSON.parse(text) as unknown;
    if (category === 'knowledge' || category === 'references') {
      return { title, content: JSON.stringify(parsed, null, 2), sourceFormat: 'json' };
    }
    return { title, content: parsed, sourceFormat: 'json' };
  }

  return { title, content: text, sourceFormat: 'text' };
}
