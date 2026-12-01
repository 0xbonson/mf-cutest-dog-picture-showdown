// Entry for "Cutest Dog Picture Showdown" (make.fun).
// Draws a cute dog portrait into /output/entry.png (or MAKEFUN_OUTPUT_DIR).
// Pure Node standard library: no network, no third-party deps.

import fs from "node:fs";
import zlib from "node:zlib";

const W = 1024;
const H = 1024;

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
fs.mkdirSync(outDir, { recursive: true });

// ---------- framebuffer ----------
const buf = new Uint8Array(W * H * 4);

function idx(x: number, y: number) {
  return (y * W + x) * 4;
}

function blend(x: number, y: number, r: number, g: number, b: number, a: number) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = idx(x, y);
  if (a >= 255) {
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
    return;
  }
  if (a <= 0) return;
  const oa = buf[i + 3];
  if (oa === 0) {
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = a;
    return;
  }
  const na = a + (oa * (255 - a)) / 255;
  buf[i] = (r * a + buf[i] * oa * (255 - a) / 255) / na;
  buf[i + 1] = (g * a + buf[i + 1] * oa * (255 - a) / 255) / na;
  buf[i + 2] = (b * a + buf[i + 2] * oa * (255 - a) / 255) / na;
  buf[i + 3] = na;
}

function fillRect(x0: number, y0: number, w: number, h: number, r: number, g: number, b: number, a = 255) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++) blend(x, y, r, g, b, a);
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, r: number, g: number, b: number, a = 255) {
  const x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
  const y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d <= 1) {
        // soft edge
        const edge = Math.max(0, 1 - d);
        const aa = Math.min(a, Math.round(255 * Math.min(1, edge * 4)));
        blend(x, y, r, g, b, Math.max(aa, a === 255 ? 200 : a));
      }
    }
  }
}

// gradient ellipse: color function
function fillEllipseGrad(cx: number, cy: number, rx: number, ry: number, fn: (x: number, y: number) => [number, number, number, number]) {
  const x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
  const y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) {
        const [r, g, b, a] = fn(x, y);
        blend(x, y, r, g, b, a);
      }
    }
  }
}

// ---------- background ----------
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const cx = x - W / 2, cy = y - H / 2;
    const t = Math.min(1, Math.hypot(cx, cy) / (W * 0.72));
    const r = Math.round(245 - t * 40);
    const g = Math.round(230 - t * 30);
    const b = Math.round(240 - t * 10);
    blend(x, y, r, g, b, 255);
  }
}
// spotlight behind head
fillEllipse(512, 470, 380, 360, 255, 248, 225, 70);
// bokeh
const bokeh = [
  [180, 220, 90, 90, 230, 210, 255],
  [860, 180, 70, 70, 255, 220, 235],
  [820, 820, 110, 110, 220, 240, 255],
  [200, 800, 60, 60, 255, 235, 220],
];
for (const [cx, cy, rx, ry, r, g, b] of bokeh) fillEllipse(cx, cy, rx, ry, r, g, b, 45);

// small flower tucked by the left ear
fillEllipse(238, 235, 26, 26, 255, 245, 235, 255);
for (let k = 0; k < 6; k++) {
  const ang = (k / 6) * Math.PI * 2;
  fillEllipse(238 + Math.cos(ang) * 30, 235 + Math.sin(ang) * 30, 14, 14, 255, 175, 195, 240);
}
fillEllipse(238, 235, 9, 9, 255, 210, 90, 255);
const headCx = 512, headCy = 500;
// ears (floppy)
fillEllipse(300, 300, 118, 175, 150, 95, 55, 255);
fillEllipse(724, 300, 118, 175, 150, 95, 55, 255);
// inner ear
fillEllipse(300, 330, 70, 120, 230, 160, 170, 255);
fillEllipse(724, 330, 70, 120, 230, 160, 170, 255);

// head
fillEllipseGrad(headCx, headCy, 300, 280, (x, y) => {
  const dx = (x - headCx) / 300;
  const dy = (y - headCy) / 280;
  const t = Math.min(1, Math.hypot(dx, dy));
  const r = Math.round(225 - t * 30);
  const g = Math.round(170 - t * 30);
  const b = Math.round(110 - t * 20);
  return [r, g, b, 255];
});

// muzzle
fillEllipse(512, 610, 160, 115, 245, 230, 210, 255);
// muzzle shadow
fillEllipse(512, 640, 120, 40, 220, 200, 175, 60);

// eyes
const eyeY = 470;
for (const ex of [430, 594]) {
  // white
  fillEllipse(ex, eyeY, 58, 58, 250, 250, 250, 255);
  // iris
  fillEllipse(ex, eyeY + 4, 34, 34, 70, 50, 35, 255);
  // pupil
  fillEllipse(ex, eyeY + 4, 18, 18, 20, 15, 10, 255);
  // highlight
  fillEllipse(ex - 12, eyeY - 12, 12, 12, 255, 255, 255, 230);
  fillEllipse(ex + 6, eyeY - 4, 5, 5, 255, 255, 255, 180);
}

// eyebrows (cute raised)
fillEllipse(430, 405, 46, 12, 120, 80, 50, 180);
fillEllipse(594, 405, 46, 12, 120, 80, 50, 180);

// nose
fillEllipse(512, 575, 42, 28, 40, 30, 25, 255);
fillEllipse(504, 568, 10, 7, 90, 75, 60, 160);

// mouth + smile
for (let t = -1; t <= 1; t += 0.001) {
  // simple arc via pixels
}
// draw smile as ellipse outline approximated
for (let a2 = -0.9; a2 <= 0.9; a2 += 0.002) {
  const x = 512 + Math.round(Math.sin(a2) * 70);
  const y = 600 + Math.round((Math.cos(a2) - 0.3) * 30);
  blend(x, y, 90, 60, 45, 255);
  blend(x, y + 1, 90, 60, 45, 255);
}
// tongue
fillEllipse(512, 625, 34, 22, 235, 120, 140, 255);
fillEllipse(512, 618, 34, 12, 245, 230, 210, 255);

// blush
fillEllipse(360, 560, 55, 32, 240, 150, 170, 110);
fillEllipse(664, 560, 55, 32, 240, 150, 170, 110);

// collar
fillRect(332, 700, 360, 46, 200, 60, 70, 255);
fillRect(332, 700, 360, 10, 230, 90, 100, 200);
// bow tie
fillEllipse(512, 723, 52, 34, 230, 60, 90, 255);
fillEllipse(470, 723, 30, 22, 230, 60, 90, 255);
fillEllipse(554, 723, 30, 22, 230, 60, 90, 255);
fillEllipse(512, 723, 12, 12, 250, 200, 210, 255);

// vignette for craft
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const dx = (x - W / 2) / (W / 2);
    const dy = (y - H / 2) / (H / 2);
    const v = Math.min(1, Math.hypot(dx, dy));
    const dim = 1 - v * v * 0.28;
    const i = idx(x, y);
    buf[i] = Math.round(buf[i] * dim);
    buf[i + 1] = Math.round(buf[i + 1] * dim);
    buf[i + 2] = Math.round(buf[i + 2] * dim);
  }
}

// ---------- PNG encode ----------
function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  const c = crc32(Buffer.concat([t, data]));
  crc.writeUInt32BE(c, 0);
  return Buffer.concat([len, t, data, crc]);
}

// raw scanlines
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0; // filter 0
  for (let x = 0; x < W; x++) {
    const i = idx(x, y);
    const o = y * (1 + W * 4) + 1 + x * 4;
    raw[o] = buf[i];
    raw[o + 1] = buf[i + 1];
    raw[o + 2] = buf[i + 2];
    raw[o + 3] = buf[i + 3];
  }
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // color type RGBA
ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

const idat = zlib.deflateSync(raw, { level: 9 });

const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const png = Buffer.concat([
  sig,
  chunk("IHDR", ihdr),
  chunk("IDAT", idat),
  chunk("IEND", Buffer.alloc(0)),
]);

const outPath = `${outDir}/entry.png`;
fs.writeFileSync(outPath, png);
fs.writeFileSync(`${outDir}/entry.txt`, "cute golden puppy portrait\n");
console.log(`wrote ${outPath} (${png.length} bytes)`);
