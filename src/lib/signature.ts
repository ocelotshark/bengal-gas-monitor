/**
 * Signatures are stored as compact stroke data:
 *   "W,H|x,y x,y x,y|x,y x,y"
 * W,H is the pad size when signed, so it can be scaled for display and PDFs.
 */
export type Point = { x: number; y: number };
export type Signature = { width: number; height: number; strokes: Point[][] };

export function encodeSignature(sig: Signature): string {
  const strokes = sig.strokes
    .filter((s) => s.length > 0)
    .map((s) => s.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(' '));
  if (!strokes.length) return '';
  return [`${Math.round(sig.width)},${Math.round(sig.height)}`, ...strokes].join('|');
}

export function decodeSignature(raw: string | null | undefined): Signature | null {
  if (!raw) return null;
  const [size, ...rest] = raw.split('|');
  const [width, height] = size.split(',').map(Number);
  if (!width || !height) return null;
  const strokes = rest.map((s) =>
    s.split(' ').map((pair) => {
      const [x, y] = pair.split(',').map(Number);
      return { x, y };
    })
  );
  return { width, height, strokes };
}

/** Smooth path through the points using quadratic midpoints. */
export function strokeToPath(points: Point[]): string {
  if (!points.length) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M${p.x} ${p.y} l0.1 0`;
  }
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const n = points[i + 1];
    d += ` Q${p.x} ${p.y} ${(p.x + n.x) / 2} ${(p.y + n.y) / 2}`;
  }
  const last = points[points.length - 1];
  d += ` L${last.x} ${last.y}`;
  return d;
}

/** Standalone SVG markup, for embedding in PDF exports. */
export function signatureSvg(raw: string | null | undefined, height = 48): string {
  const sig = decodeSignature(raw);
  if (!sig) return '';
  const width = Math.round((sig.width / sig.height) * height);
  const paths = sig.strokes
    .map(
      (s) =>
        `<path d="${strokeToPath(s)}" fill="none" stroke="#0A1A2F" stroke-width="${Math.max(3, sig.height / 32)}" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${sig.width} ${sig.height}">${paths}</svg>`;
}
