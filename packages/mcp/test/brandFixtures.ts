import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

type RGBA = [number, number, number, number];

const hex = (value: string): RGBA =>
  // `concat` widens the tuple to number[]; it's always r, g, b and alpha.
  [1, 3, 5].map((start) => Number.parseInt(value.slice(start, start + 2), 16)).concat(255) as RGBA;

function encode({
  format,
  width,
  height,
  paint,
}: {
  format: 'png' | 'jpeg';
  width: number;
  height: number;
  paint: (x: number, y: number) => RGBA;
}): Buffer {
  const data = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) data.set(paint(x, y), (y * width + x) * 4);
  }
  if (format === 'jpeg') return jpeg.encode({ width, height, data }, 95).data;
  const image = new PNG({ width, height });
  image.data = data;
  return PNG.sync.write(image);
}

const inRect = ([x, y]: number[], [left, top, right, bottom]: number[]) =>
  x >= left && x < right && y >= top && y < bottom;

export const transparentLogo = () =>
  encode({
    format: 'png',
    width: 240,
    height: 140,
    paint: (x, y) => {
      if (inRect([x, y], [20, 20, 130, 120])) return hex('#0a3d91');
      const distance = Math.hypot(x - 185, y - 70);
      if (distance < 40) return hex('#f5a623');
      // One-pixel soft edge, like a real exported logo.
      if (distance < 41) return [245, 166, 35, 128];
      return [0, 0, 0, 0];
    },
  });

export const photoLogo = () =>
  encode({
    format: 'jpeg',
    width: 320,
    height: 220,
    paint: (x, y) => {
      if (inRect([x, y], [110, 70, 210, 150])) return hex('#d0021b');
      const noise = ((x * 7919 + y * 104729) % 23) - 11;
      const t = y / 220;
      return [
        Math.round(90 + 60 * t + noise),
        Math.round(150 + 40 * t + noise),
        Math.round(220 - 120 * t + noise),
        255,
      ];
    },
  });

export const monoLogo = () =>
  encode({
    format: 'png',
    width: 200,
    height: 100,
    paint: (x, y) => (inRect([x, y], [30, 30, 170, 70]) ? hex('#111111') : hex('#ffffff')),
  });

export const stripes = ['#e63946', '#2a9d8f', '#e9c46a', '#264653'];
export const multicolorLogo = () =>
  encode({
    format: 'png',
    width: 260,
    height: 120,
    paint: (x, y) => {
      if (!inRect([x, y], [20, 20, 240, 100])) return hex('#ffffff');
      // Widths 40%, 30%, 20%, 10% so the order is clear.
      const position = (x - 20) / 220;
      return hex(stripes[position < 0.4 ? 0 : position < 0.7 ? 1 : position < 0.9 ? 2 : 3]);
    },
  });

export const bigLogo = () =>
  encode({
    format: 'png',
    width: 2000,
    height: 2000,
    paint: (x, y) => (inRect([x, y], [400, 400, 1600, 1600]) ? hex('#0a3d91') : hex('#ffffff')),
  });

export const flatSVG = `<?xml version="1.0"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" onload="alert('svg')">
  <script>alert('nope')</script>
  <image href="https://example.com/tracker.png" width="1" height="1"/>
  <rect width="200" height="100" fill="#FFFFFF"/>
  <path d="M10 10h80v80H10z" fill="#0a3d91"/>
  <path d="M20 20h20v20H20z" fill="#0A3D91"/>
  <circle cx="150" cy="50" r="30" style="fill: #f5a623; stroke: none"/>
  <text fill="rebeccapurple">Brand</text>
</svg>`;

export const gradientSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">
  <defs><style>.word { fill: #1a1a2e; }</style>
    <linearGradient id="g"><stop offset="0" stop-color="#ff6b6b"/><stop offset="1" stop-color="rgb(78, 205, 196)"/></linearGradient>
  </defs>
  <rect width="200" height="60" fill="url(#g)"/>
  <text class="word" y="90">Wave</text>
</svg>`;

// `lines` go in unescaped, so a parenthesis in one would end its PDF string early. They're set at
// 0.1 pt so hundreds of lines and thousands of characters each fit on the page, since text past the
// page's edge doesn't reach the extracted text; 1.5 pt apart, as rows under 1 pt apart read as one.
export function brandManualPDF(fontName = 'OpenSans-SemiBoldItalic', lines: string[] = []): Buffer {
  const stream = [
    '0.039 0.239 0.569 rg 50 600 200 100 re f',
    '0.96 0.65 0.14 rg 300 600 100 100 re f',
    'BT /F1 14 Tf 0 0 0 rg 50 500 Td (Ocean Blue #0A3D91) Tj',
    '0 -20 Td (Sunrise CMYK 0 32 86 4) Tj',
    '0 -20 Td (Corner radius: 4 px) Tj',
    '0 -20 Td (Body text size 16 px) Tj',
    '/F1 0.1 Tf',
    ...lines.map((line) => `0 -1.5 Td (${line}) Tj`),
    'ET',
  ].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    `<< /Type /Font /Subtype /TrueType /BaseFont /ABCDEF+${fontName} /FirstChar 32 /LastChar 126 /Widths [${Array(95).fill(600).join(' ')}] /FontDescriptor 6 0 R >>`,
    `<< /Type /FontDescriptor /FontName /ABCDEF+${fontName} /Flags 32 /FontBBox [0 0 1000 1000] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 >>`,
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(out.length);
    out += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  // style-check keep: out.length must be read before the xref table is appended; inlined below, it would be read after.
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

export function interlacedPNG(): Buffer {
  // 8-byte signature, then IHDR: its data starts at byte 16 and the interlace flag is byte 28 of the file.
  const header = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(header);
  header.writeUInt32BE(13, 8);
  header.write('IHDR', 12);
  header.writeUInt32BE(8, 16);
  header.writeUInt32BE(8, 20);
  header[24] = 8;
  header[25] = 2;
  header[28] = 1;
  return Buffer.concat([header, Buffer.alloc(30_000, 0x78)]);
}
