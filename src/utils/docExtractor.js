const fs = require('fs');
const path = require('path');

/**
 * Extracts readable text (or base64 image dataUrl for vision models) from
 * uploaded PDF, Word (.docx), Excel (.xlsx/.xls/.csv), PowerPoint (.pptx), text, or image files.
 */
async function extractDocumentContent(filePath, filename = '', mimeType = '') {
  const ext = path.extname(filename || filePath).toLowerCase();
  const buffer = fs.readFileSync(filePath);

  if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext) || String(mimeType).startsWith('image/')) {
    const mime = mimeType || (ext === '.png' ? 'image/png' : 'image/jpeg');
    return {
      kind: 'image',
      dataUrl: `data:${mime};base64,${buffer.toString('base64')}`,
      text: `[Image file: ${filename}]`,
    };
  }

  if (ext === '.pdf') {
    const pdfParse = require('pdf-parse');
    const parsed = await pdfParse(buffer);
    return {
      kind: 'text',
      text: String(parsed?.text || '').trim(),
    };
  }

  if (ext === '.docx' || ext === '.doc') {
    const mammoth = require('mammoth');
    const res = await mammoth.extractRawText({ buffer });
    return {
      kind: 'text',
      text: String(res?.value || '').trim(),
    };
  }

  if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') {
    const XLSX = require('xlsx');
    const wb = XLSX.read(buffer, { type: 'buffer' });
    const parts = (wb.SheetNames || []).map((name) => {
      const sheet = wb.Sheets[name];
      const csv = XLSX.utils.sheet_to_csv(sheet);
      return `--- Sheet: ${name} ---\n${csv}`;
    });
    return {
      kind: 'text',
      text: parts.join('\n\n').trim(),
    };
  }

  if (ext === '.pptx' || ext === '.ppt') {
    const AdmZip = require('adm-zip');
    const zip = new AdmZip(buffer);
    const slideEntries = zip
      .getEntries()
      .filter((e) => /^ppt\/slides\/slide\d+\.xml$/i.test(e.entryName))
      .sort((a, b) => {
        const na = Number((a.entryName.match(/\d+/) || [0])[0]);
        const nb = Number((b.entryName.match(/\d+/) || [0])[0]);
        return na - nb;
      });
    const slides = slideEntries.map((entry, idx) => {
      const xml = entry.getData().toString('utf8');
      const runs = [...xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)].map((m) =>
        m[1]
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .trim()
      );
      return `--- Slide ${idx + 1} ---\n${runs.filter(Boolean).join(' ')}`;
    });
    return {
      kind: 'text',
      text: slides.join('\n\n').trim(),
    };
  }

  // Fallback for .txt or plain text
  return {
    kind: 'text',
    text: buffer.toString('utf8').trim(),
  };
}

module.exports = { extractDocumentContent };
