const fs = require('fs');
const path = require('path');

const targetSize = 50 * 1024 * 1024;
const output = path.resolve(__dirname, '..', 'outputs', 'pdf-test-file-50MiB.pdf');
const pageCount = 12;
const objects = [];

function add(number, body) {
  objects[number] = `${number} 0 obj\n${body}\nendobj\n`;
}

const pageRefs = Array.from({ length: pageCount }, (_, index) => `${3 + index} 0 R`).join(' ');
add(1, '<< /Type /Catalog /Pages 2 0 R >>');
add(2, `<< /Type /Pages /Kids [${pageRefs}] /Count ${pageCount} >>`);

for (let i = 0; i < pageCount; i += 1) {
  const page = 3 + i;
  const content = 3 + pageCount + i;
  const stream = [
    'BT',
    '/F1 24 Tf',
    '72 760 Td',
    '(PDF Test File) Tj',
    '0 -42 Td',
    '/F1 15 Tf',
    `(Neutral Placeholder Page ${i + 1}) Tj`,
    '0 -38 Td',
    '/F1 11 Tf',
    '(This page contains neutral placeholder content for PDF testing.) Tj',
    '0 -18 Td',
    '(No sensitive, personal, or production content is included.) Tj',
    '0 -560 Td',
    '/F1 8 Tf',
    `(PDF TEST FILE - Page ${i + 1} of ${pageCount}) Tj`,
    'ET',
  ].join('\n');
  add(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${3 + pageCount * 2} 0 R >> >> /Contents ${content} 0 R >>`);
  add(content, `<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream`);
}
add(3 + pageCount * 2, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');

let pdf = '%PDF-1.4\n%PDF test file\n';
const offsets = [0];
for (let number = 1; number < objects.length; number += 1) {
  offsets[number] = Buffer.byteLength(pdf, 'ascii');
  pdf += objects[number];
}
const xref = Buffer.byteLength(pdf, 'ascii');
pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
for (let number = 1; number < objects.length; number += 1) {
  pdf += `${String(offsets[number]).padStart(10, '0')} 00000 n \n`;
}
pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R /Info << /Title (50 MiB PDF Test File) /Author (Codex) >> >>\nstartxref\n${xref}\n%%EOF\n`;

const base = Buffer.from(pdf, 'ascii');
if (base.length > targetSize) throw new Error('Base PDF exceeds target size.');
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, base);
fs.appendFileSync(output, Buffer.alloc(targetSize - base.length, 0x20));
const finalSize = fs.statSync(output).size;
if (finalSize !== targetSize) throw new Error(`Size verification failed: ${finalSize}`);
console.log(`Created ${output} (${finalSize} bytes)`);
