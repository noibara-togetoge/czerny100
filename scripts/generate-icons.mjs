import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function inRoundedRect(x, y, rx, ry, rw, rh, radius) {
  if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
  const cx = Math.max(rx + radius, Math.min(x, rx + rw - radius));
  const cy = Math.max(ry + radius, Math.min(y, ry + rh - radius));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function renderIcon(size, maskable) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 512;
  const pad = maskable ? 0.8 : 1.0;

  const bg = [17, 24, 39, 255]; // #111827
  const white = [255, 255, 255, 255];
  const divider = [229, 231, 235, 255]; // #e5e7eb
  const indigo = [79, 70, 229, 255]; // #4f46e5

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      // Normalized 0..512 coords
      const ux = (px + 0.5) / scale;
      const uy = (py + 0.5) / scale;
      // Scale around center for maskable safe-zone
      const x = 256 + (ux - 256) / pad;
      const y = 256 + (uy - 256) / pad;

      let color = [0, 0, 0, 0];
      const inOuter = maskable ? true : inRoundedRect(ux, uy, 0, 0, 512, 512, 112);

      if (inOuter) {
        color = bg;
        // White keyboard body
        if (inRoundedRect(x, y, 76, 136, 360, 240, 28)) {
          color = white;
          // Key dividers
          if (
            Math.abs(x - 166) <= 3 ||
            Math.abs(x - 256) <= 3 ||
            Math.abs(x - 346) <= 3
          ) {
            color = divider;
          }
          // Black keys
          if (inRoundedRect(x, y, 138, 132, 56, 152, 10)) {
            color = bg;
          } else if (inRoundedRect(x, y, 228, 132, 56, 152, 10)) {
            color = bg;
          } else if (inRoundedRect(x, y, 318, 132, 56, 152, 10)) {
            color = indigo;
            const dx = x - 346;
            const dy = y - 252;
            if (dx * dx + dy * dy <= 10 * 10) {
              color = white;
            }
          }
        }
      }

      const idx = (py * size + px) * 4;
      rgba[idx] = color[0];
      rgba[idx + 1] = color[1];
      rgba[idx + 2] = color[2];
      rgba[idx + 3] = color[3];
    }
  }
  return encodePNG(size, size, rgba);
}

const outDir = path.resolve(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon-192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(outDir, 'icon-maskable-512.png'), renderIcon(512, true));
console.log('Generated PWA icons in public/icons/');
