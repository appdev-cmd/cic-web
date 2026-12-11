export interface Point2D {
  x: number;
  y: number;
}

export interface SingleCurlFrameOptions {
  width: number;
  height: number;
  progress: number;
  frontCanvas: HTMLCanvasElement | null;
  underCanvas: HTMLCanvasElement | null;
}

export interface DoubleCurlFrameOptions {
  pageWidth: number;
  pageHeight: number;
  progress: number;
  leftBase: HTMLCanvasElement | null;
  rightFront: HTMLCanvasElement | null;
  leftBack: HTMLCanvasElement | null;
  rightUnder: HTMLCanvasElement | null;
  hasLeftBasePage: boolean;
  hasLeftBackPage: boolean;
  hasRightFrontPage: boolean;
  hasRightUnderPage: boolean;
}

const EPSILON = 1e-6;

/** Sutherland-Hodgman polygon clip against half-plane `(P - M)·n >= 0` or `<= 0`. */
export function clipPolygonHalfPlane(
  poly: Point2D[],
  mx: number,
  my: number,
  nx: number,
  ny: number,
  keepPositive: boolean
): Point2D[] {
  if (poly.length === 0) return [];
  const sign = keepPositive ? 1 : -1;
  const dist = (p: Point2D) => ((p.x - mx) * nx + (p.y - my) * ny) * sign;

  const out: Point2D[] = [];
  for (let i = 0; i < poly.length; i += 1) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = dist(a);
    const db = dist(b);
    const aIn = da >= -EPSILON;
    const bIn = db >= -EPSILON;

    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    } else if (!aIn && bIn) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      out.push(b);
    }
  }
  return out;
}

/** 2D affine reflection matrix `[a, b, c, d, e, f]` across fold line `(M, n)`. */
export function getReflectionMatrix(
  mx: number,
  my: number,
  nx: number,
  ny: number
): [number, number, number, number, number, number] {
  const a = 1 - 2 * nx * nx;
  const b = -2 * nx * ny;
  const c = -2 * nx * ny;
  const d = 1 - 2 * ny * ny;
  const dot = mx * nx + my * ny;
  const e = 2 * nx * dot;
  const f = 2 * ny * dot;
  return [a, b, c, d, e, f];
}

export function reflectPolygon(
  poly: Point2D[],
  mx: number,
  my: number,
  nx: number,
  ny: number
): Point2D[] {
  const [a, b, c, d, e, f] = getReflectionMatrix(mx, my, nx, ny);
  return poly.map((p) => ({
    x: a * p.x + c * p.y + e,
    y: b * p.x + d * p.y + f,
  }));
}

function tracePolygon(ctx: CanvasRenderingContext2D, poly: Point2D[]): void {
  if (poly.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(poly[0].x, poly[0].y);
  for (let i = 1; i < poly.length; i += 1) {
    ctx.lineTo(poly[i].x, poly[i].y);
  }
  ctx.closePath();
}

function drawPageOrPlaceholder(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement | null,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  if (canvas && canvas.width > 0 && canvas.height > 0) {
    ctx.drawImage(canvas, x, y, w, h);
    return;
  }
  ctx.fillStyle = '#f8f7f4';
  ctx.fillRect(x, y, w, h);
}

function drawCurlShadingAndHighlight(
  ctx: CanvasRenderingContext2D,
  backPoly: Point2D[],
  mx: number,
  my: number,
  nx: number,
  ny: number
): void {
  if (backPoly.length < 3) return;
  let maxD = 0;
  for (const p of backPoly) {
    const d = -((p.x - mx) * nx + (p.y - my) * ny);
    if (d > maxD) maxD = d;
  }
  if (maxD <= 1) return;

  const grad = ctx.createLinearGradient(mx, my, mx - nx * maxD, my - ny * maxD);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(0.16, 'rgba(255, 255, 255, 0.52)');
  grad.addColorStop(0.42, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.16)');

  tracePolygon(ctx, backPoly);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawRevealedCastShadow(
  ctx: CanvasRenderingContext2D,
  revealedPoly: Point2D[],
  mx: number,
  my: number,
  nx: number,
  ny: number,
  shadowWidth: number
): void {
  if (revealedPoly.length < 3 || shadowWidth <= 1) return;
  ctx.save();
  tracePolygon(ctx, revealedPoly);
  ctx.clip();

  const grad = ctx.createLinearGradient(mx, my, mx + nx * shadowWidth, my + ny * shadowWidth);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  grad.addColorStop(0.35, 'rgba(15, 23, 42, 0.12)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');

  ctx.fillStyle = grad;
  tracePolygon(ctx, revealedPoly);
  ctx.fill();
  ctx.restore();
}

export function renderSinglePageCurlFrame(
  ctx: CanvasRenderingContext2D,
  opts: SingleCurlFrameOptions
): void {
  const { width, height, progress, frontCanvas, underCanvas } = opts;
  ctx.clearRect(0, 0, width, height);

  if (progress <= 0.001) {
    drawPageOrPlaceholder(ctx, frontCanvas, 0, 0, width, height);
    return;
  }
  if (progress >= 0.999) {
    drawPageOrPlaceholder(ctx, underCanvas, 0, 0, width, height);
    return;
  }

  const pageRect: Point2D[] = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];

  const cx = width;
  const cy = height;
  const fx = width - 2.08 * width * progress;
  const fy = height - Math.sin(progress * Math.PI) * height * 0.28;

  const dx = cx - fx;
  const dy = cy - fy;
  const len = Math.hypot(dx, dy);
  if (len <= EPSILON) {
    drawPageOrPlaceholder(ctx, frontCanvas, 0, 0, width, height);
    return;
  }

  const nx = dx / len;
  const ny = dy / len;
  const mx = (cx + fx) * 0.5;
  const my = (cy + fy) * 0.5;

  const revealedPoly = clipPolygonHalfPlane(pageRect, mx, my, nx, ny, true);
  const flatPoly = clipPolygonHalfPlane(pageRect, mx, my, nx, ny, false);

  // Layer 1: Revealed destination page beneath the curled sheet + cast fold shadow.
  drawPageOrPlaceholder(ctx, underCanvas, 0, 0, width, height);
  drawRevealedCastShadow(ctx, revealedPoly, mx, my, nx, ny, Math.min(width * 0.16, 88));

  // Layer 2: Remaining flat portion of the outgoing page.
  if (flatPoly.length >= 3) {
    ctx.save();
    tracePolygon(ctx, flatPoly);
    ctx.clip();
    drawPageOrPlaceholder(ctx, frontCanvas, 0, 0, width, height);
    ctx.restore();
  }

  // Layer 3: Peeled corner reflected across fold line, showing subtle paper back + sheen.
  const backPoly = reflectPolygon(revealedPoly, mx, my, nx, ny);
  if (backPoly.length >= 3) {
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.34)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = -nx * 6;
    ctx.shadowOffsetY = -ny * 6;
    tracePolygon(ctx, backPoly);
    ctx.fillStyle = '#faf8f4';
    ctx.fill();
    ctx.restore();

    ctx.save();
    tracePolygon(ctx, backPoly);
    ctx.clip();
    ctx.fillStyle = '#faf8f4';
    ctx.fillRect(-width * 2, -height * 2, width * 5, height * 5);

    const [a, b, c, d, e, f] = getReflectionMatrix(mx, my, nx, ny);
    ctx.save();
    ctx.transform(a, b, c, d, e, f);
    ctx.globalAlpha = 0.1;
    drawPageOrPlaceholder(ctx, frontCanvas, 0, 0, width, height);
    ctx.restore();

    drawCurlShadingAndHighlight(ctx, backPoly, mx, my, nx, ny);
    ctx.restore();
  }
}

export function renderDoubleSpreadCurlFrame(
  ctx: CanvasRenderingContext2D,
  opts: DoubleCurlFrameOptions
): void {
  const {
    pageWidth: pw,
    pageHeight: h,
    progress,
    leftBase,
    rightFront,
    leftBack,
    rightUnder,
    hasLeftBasePage,
    hasLeftBackPage,
    hasRightFrontPage,
    hasRightUnderPage,
  } = opts;
  const totalWidth = pw * 2;
  ctx.clearRect(0, 0, totalWidth, h);

  if (progress <= 0.001) {
    if (hasLeftBasePage) drawPageOrPlaceholder(ctx, leftBase, 0, 0, pw, h);
    if (hasRightFrontPage) drawPageOrPlaceholder(ctx, rightFront, pw, 0, pw, h);
    return;
  }
  if (progress >= 0.999) {
    if (hasLeftBackPage) drawPageOrPlaceholder(ctx, leftBack, 0, 0, pw, h);
    if (hasRightUnderPage) drawPageOrPlaceholder(ctx, rightUnder, pw, 0, pw, h);
    return;
  }

  // Layer 1: Left static base page (transparent when null cover back).
  if (hasLeftBasePage) {
    drawPageOrPlaceholder(ctx, leftBase, 0, 0, pw, h);
  }

  const rightRect: Point2D[] = [
    { x: pw, y: 0 },
    { x: totalWidth, y: 0 },
    { x: totalWidth, y: h },
    { x: pw, y: h },
  ];

  const cx = totalWidth;
  const cy = h;
  const fx = pw + pw * Math.cos(progress * Math.PI);
  const fy = h - Math.sin(progress * Math.PI) * h * 0.22;

  const dx = cx - fx;
  const dy = cy - fy;
  const len = Math.hypot(dx, dy);
  if (len <= EPSILON) {
    if (hasRightFrontPage) drawPageOrPlaceholder(ctx, rightFront, pw, 0, pw, h);
    return;
  }

  const nx = dx / len;
  const ny = dy / len;
  const mx = (cx + fx) * 0.5;
  const my = (cy + fy) * 0.5;

  const revealedRight = clipPolygonHalfPlane(rightRect, mx, my, nx, ny, true);
  const flatRight = clipPolygonHalfPlane(rightRect, mx, my, nx, ny, false);

  // Layer 2: Revealed region on right half (`rightUnder`) + cast shadow.
  if (revealedRight.length >= 3 && hasRightUnderPage) {
    ctx.save();
    tracePolygon(ctx, revealedRight);
    ctx.clip();
    drawPageOrPlaceholder(ctx, rightUnder, pw, 0, pw, h);
    ctx.restore();
    drawRevealedCastShadow(ctx, revealedRight, mx, my, nx, ny, Math.min(pw * 0.16, 76));
  }

  // Layer 3: Flat remaining region on right half (`rightFront`).
  if (flatRight.length >= 3 && hasRightFrontPage) {
    ctx.save();
    tracePolygon(ctx, flatRight);
    ctx.clip();
    drawPageOrPlaceholder(ctx, rightFront, pw, 0, pw, h);
    ctx.restore();
  }

  // Layer 4: Back side of curled right leaf carrying the real left-hand destination page.
  const backPoly = reflectPolygon(revealedRight, mx, my, nx, ny);
  if (backPoly.length >= 3 && hasLeftBackPage) {
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.32)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = -nx * 5;
    ctx.shadowOffsetY = -ny * 5;
    tracePolygon(ctx, backPoly);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    ctx.save();
    tracePolygon(ctx, backPoly);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-pw, -h, pw * 4, h * 3);

    const [a, b, c, d, e, f] = getReflectionMatrix(mx, my, nx, ny);
    ctx.save();
    ctx.transform(a, b, c, d, e, f);
    ctx.translate(totalWidth, 0);
    ctx.scale(-1, 1);
    drawPageOrPlaceholder(ctx, leftBack, 0, 0, pw, h);
    ctx.restore();

    drawCurlShadingAndHighlight(ctx, backPoly, mx, my, nx, ny);
    ctx.restore();
  }
}
