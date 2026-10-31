#!/usr/bin/env node
/**
 * Gerador determinístico de Assets de Marca (Ícone 1024x1024, Adaptive Icon 1024x1024 e Splash 1024x1024)
 * Usa renderização vetorial SDF (Signed Distance Field) com anti-aliasing em 1024x1024 RGBA PNG.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Utilitário de codificação PNG (RGBA 8-bit)
function encodePNG(width, height, rgbaData) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  function crc32(buf) {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc ^= buf[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function makeChunk(type, data) {
    const typeBuf = Buffer.from(type, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    const crcInput = Buffer.concat([typeBuf, data]);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(crcInput), 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Filtra linhas com filtro 0 (None)
  const rawScanlines = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    rawScanlines[rowStart] = 0;
    rgbaData.copy(rawScanlines, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(rawScanlines, { level: 6 });
  const idat = makeChunk('IDAT', compressed);
  const iend = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, makeChunk('IHDR', ihdr), idat, iend]);
}

// Funções geométricas SDF com anti-aliasing suave
function clamp(v, min = 0, max = 1) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function blendPixel(buf, idx, r, g, b, alpha) {
  if (alpha <= 0) return;
  const a = clamp(alpha, 0, 1);
  buf[idx] = Math.round(lerp(buf[idx], r, a));
  buf[idx + 1] = Math.round(lerp(buf[idx + 1], g, a));
  buf[idx + 2] = Math.round(lerp(buf[idx + 2], b, a));
  buf[idx + 3] = 255;
}

function sdRoundedRect(px, py, cx, cy, halfW, halfH, radius) {
  const dx = Math.abs(px - cx) - (halfW - radius);
  const dy = Math.abs(py - cy) - (halfH - radius);
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return outside + inside - radius;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function drawEmblemOnCanvas(buf, W, H, scale = 1.0, centerY = H / 2) {
  const centerX = W / 2;

  // Lista de segmentos do carrinho de supermercado (coordenadas relativas ao centro em escala 1.0)
  const cartSegments = [
    [-195, -145, -145, -145], // Cabo do carrinho
    [-145, -145, -98, 65],    // Haste esquerda
    [-98, 65, 118, 65],       // Base do cesto
    [118, 65, 162, -75],      // Frente inclinada
    [-125, -75, 162, -75],    // Topo do cesto
  ];

  // Barras internas de comparação de preços [cx, topY, bottomY, halfW, R, G, B]
  const bars = [
    [-90, -45, 35, 19, 203, 213, 225], // Mês anterior (Slate)
    [-32, -88, 35, 19, 251, 191, 36],  // Pico (Amber)
    [26, -22, 35, 19, 16, 185, 129],   // Queda (Emerald 500)
    [84, 2, 35, 19, 5, 150, 105],      // Economia máxima (Emerald 600)
  ];

  // Seta de queda dentro do badge dourado
  const badgeCenterX = centerX + 185 * scale;
  const badgeCenterY = centerY - 190 * scale;
  const arrowSegments = [
    [-32, -16, -6, 12],
    [-6, 12, 12, -6],
    [12, -6, 34, 18],
    [10, 18, 34, 18],
    [34, -6, 34, 18],
  ];

  const minX = Math.max(0, Math.floor(centerX - 380 * scale));
  const maxX = Math.min(W - 1, Math.ceil(centerX + 380 * scale));
  const minY = Math.max(0, Math.floor(centerY - 380 * scale));
  const maxY = Math.min(H - 1, Math.ceil(centerY + 380 * scale));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = (y * W + x) * 4;
      const rx = (x - centerX) / scale;
      const ry = (y - centerY) / scale;

      // 1. Sombra suave do squircle branco central
      const shadowDist = sdRoundedRect(rx, ry - 16, 0, 0, 275, 275, 125);
      if (shadowDist < 28) {
        const sAlpha = clamp(1 - (shadowDist + 10) / 38, 0, 1) * 0.28;
        blendPixel(buf, idx, 2, 44, 34, sAlpha);
      }

      // 2. Squircle Branco Central
      const cardDist = sdRoundedRect(rx, ry, 0, 0, 272, 272, 122);
      if (cardDist < 1.5) {
        const cAlpha = clamp(0.5 - cardDist, 0, 1);
        const gradT = clamp((ry + 272) / 544, 0, 1);
        const cr = lerp(255, 236, gradT * 0.4);
        const cg = lerp(255, 253, gradT * 0.4);
        const cb = lerp(255, 245, gradT * 0.4);
        blendPixel(buf, idx, cr, cg, cb, cAlpha);
      }

      // 3. Barras de comparativo de preços dentro da cesta
      for (const [bx, topY, botY, bw, br, bg, bb] of bars) {
        const bcy = (topY + botY) / 2;
        const bh = (botY - topY) / 2;
        const bDist = sdRoundedRect(rx, ry, bx, bcy, bw, bh, 9);
        if (bDist < 1.5) {
          blendPixel(buf, idx, br, bg, bb, clamp(0.5 - bDist, 0, 1));
        }
      }

      // 4. Estrutura do Carrinho de Supermercado (#065F46)
      let minSegDist = 9999;
      for (const [ax, ay, bx, by] of cartSegments) {
        const d = sdSegment(rx, ry, ax, ay, bx, by);
        if (d < minSegDist) minSegDist = d;
      }
      const strokeDist = minSegDist - 14.5;
      if (strokeDist < 1.5) {
        blendPixel(buf, idx, 6, 95, 70, clamp(0.5 - strokeDist, 0, 1));
      }

      // 5. Rodas do Carrinho
      for (const wx of [-54, 96]) {
        const wy = 128;
        const wDist = Math.hypot(rx - wx, ry - wy);
        if (wDist - 29 < 1.5) {
          blendPixel(buf, idx, 6, 95, 70, clamp(0.5 - (wDist - 29), 0, 1));
        }
        if (wDist - 11 < 1.5) {
          blendPixel(buf, idx, 236, 253, 245, clamp(0.5 - (wDist - 11), 0, 1));
        }
      }

      // 6. Selo Dourado de Economia (Canto Superior Direito)
      const bDist = Math.hypot(x - badgeCenterX, y - badgeCenterY) / scale;
      if (bDist - 84 < 1.5) {
        // Borda branca externa do selo
        blendPixel(buf, idx, 255, 255, 255, clamp(0.5 - (bDist - 84), 0, 1));
      }
      if (bDist - 74 < 1.5) {
        // Preenchimento Amber/Gold
        const gt = clamp(((y - badgeCenterY) / scale + 74) / 148, 0, 1);
        blendPixel(
          buf,
          idx,
          lerp(251, 217, gt),
          lerp(191, 119, gt),
          lerp(36, 6, gt),
          clamp(0.5 - (bDist - 74), 0, 1)
        );
      }

      // 7. Seta branca dentro do selo dourado
      const arx = (x - badgeCenterX) / scale;
      const ary = (y - badgeCenterY) / scale;
      let minArrowDist = 9999;
      for (const [ax, ay, bx, by] of arrowSegments) {
        const d = sdSegment(arx, ary, ax, ay, bx, by);
        if (d < minArrowDist) minArrowDist = d;
      }
      if (minArrowDist - 7.5 < 1.5) {
        blendPixel(buf, idx, 255, 255, 255, clamp(0.5 - (minArrowDist - 7.5), 0, 1));
      }
    }
  }
}

function generateIconPNG() {
  const W = 1024;
  const H = 1024;
  const buf = Buffer.alloc(W * H * 4);

  // Fundo Gradiente Emerald (#065F46 -> #059669 -> #064E3B) + Glow Radial
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const t = (x + y) / (W + H);
      let r = lerp(6, 4, t);
      let g = lerp(115, 78, t);
      let b = lerp(82, 59, t);

      const distCenter = Math.hypot(x - 512, y - 480) / 520;
      if (distCenter < 1) {
        const glow = (1 - distCenter) * (1 - distCenter) * 0.42;
        r = lerp(r, 52, glow);
        g = lerp(g, 211, glow);
        b = lerp(b, 153, glow);
      }

      buf[idx] = Math.round(r);
      buf[idx + 1] = Math.round(g);
      buf[idx + 2] = Math.round(b);
      buf[idx + 3] = 255;
    }
  }

  // Anel sutil de radar
  for (let y = 80; y < H - 80; y++) {
    for (let x = 80; x < W - 80; x++) {
      const d = Math.abs(Math.hypot(x - 512, y - 512) - 380);
      if (d < 2.0) {
        blendPixel(buf, (y * W + x) * 4, 167, 243, 208, (2.0 - d) * 0.16);
      }
    }
  }

  drawEmblemOnCanvas(buf, W, H, 1.0, 512);
  return encodePNG(W, H, buf);
}

function generateSplashPNG() {
  const W = 1024;
  const H = 1024;
  const buf = Buffer.alloc(W * H * 4);

  // Fundo Claro Fresh Market (#F8FAFC -> #ECFDF5) com aura esmeralda central
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      let r = 248;
      let g = 250;
      let b = 252;

      const dist = Math.hypot(x - 512, y - 512) / 460;
      if (dist < 1) {
        const aura = (1 - dist) * 0.65;
        r = lerp(r, 209, aura);
        g = lerp(g, 250, aura);
        b = lerp(b, 229, aura);
      }

      buf[idx] = Math.round(r);
      buf[idx + 1] = Math.round(g);
      buf[idx + 2] = Math.round(b);
      buf[idx + 3] = 255;
    }
  }

  // Círculo Esmeralda de base atrás do emblema na Splash
  for (let y = 120; y < H - 120; y++) {
    for (let x = 120; x < W - 120; x++) {
      const d = Math.hypot(x - 512, y - 512) - 310;
      if (d < 1.5) {
        blendPixel(
          buf,
          (y * W + x) * 4,
          5,
          150,
          105,
          clamp(0.5 - d, 0, 1) * 0.14
        );
      }
    }
  }

  drawEmblemOnCanvas(buf, W, H, 0.82, 512);
  return encodePNG(W, H, buf);
}

const assetsDir = path.join(ROOT_DIR, 'assets');
const publicDir = path.join(ROOT_DIR, 'public');
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

console.log('🎨 Gerando ícone oficial EconoMarket (1024x1024 RGBA)...');
const iconPng = generateIconPNG();
fs.writeFileSync(path.join(assetsDir, 'icon.png'), iconPng);
fs.writeFileSync(path.join(assetsDir, 'adaptive-icon.png'), iconPng);
fs.writeFileSync(path.join(publicDir, 'icon.png'), iconPng);

console.log('✨ Gerando splash screen de carregamento EconoMarket (1024x1024 RGBA)...');
const splashPng = generateSplashPNG();
fs.writeFileSync(path.join(assetsDir, 'splash.png'), splashPng);
fs.writeFileSync(path.join(publicDir, 'splash.png'), splashPng);

console.log('✅ Assets gerados com sucesso em assets/ e public/!');

