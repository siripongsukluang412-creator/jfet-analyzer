/**
 * Engineering SVG Charts
 * 1) Transfer Characteristic (ID vs VGS) + Circuit Bias Line + Q(VGSQ, IDQ)
 * 2) DC Drain Load Line (ID vs VDS) + Q(VDSQ, IDQ) + VDS(sat) boundary
 */

function fmt(v, d = 2) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '0';
  return (Math.abs(v) < 1e-12 ? 0 : v).toFixed(d);
}

function niceTicks(min, max, count = 5) {
  const span = Math.max(1e-6, max - min);
  const rawStep = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  let step = mag;
  if (norm > 5) step = 10 * mag;
  else if (norm > 2) step = 5 * mag;
  else if (norm > 1) step = 2 * mag;

  const start = Math.ceil(min / step) * step;
  const ticks = [];
  for (let v = start; v <= max + step * 1e-6; v += step) {
    ticks.push(Math.abs(v) < 1e-12 ? 0 : Number(v.toFixed(6)));
  }
  return ticks;
}

/**
 * Graph A: Transfer Curve × Bias Line
 */
export function renderTransferChart(result) {
  const W = 540, H = 360;
  const pad = { l: 64, r: 26, t: 34, b: 54 };
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;

  if (result.status === 'INVALID_INPUT') {
    return `<svg viewBox="0 0 ${W} ${H}" width="100%"><rect width="${W}" height="${H}" rx="10" fill="#fbfdff"/><text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#a65a2c" font-size="14">กรุณาตรวจสอบค่าอินพุตให้ถูกต้อง</text></svg>`;
  }

  const { device, bias, params: p, idq, vgsq, vgNode, rsEff, status } = result;

  // Determine VGS domain
  let xMin, xMax;
  if (device === 'jfet') {
    xMin = Math.min(p.vp * 1.1, vgsq - 0.5);
    xMax = Math.max(0.5, vgsq + 0.5);
  } else if (device === 'dmosfet') {
    xMin = Math.min(p.vp * 1.1, vgsq - 0.5);
    xMax = Math.max(2.0, Math.abs(p.vp) * 0.6, vgsq + 1.0, vgNode + 0.5);
  } else {
    xMin = 0;
    xMax = Math.max(p.vt + 3.0, vgsq + 1.5, vgNode + 0.5);
  }

  const transferId = (vgs) => {
    if (device === 'jfet' || device === 'dmosfet') {
      if (vgs <= p.vp) return 0;
      return p.idss * (1 - vgs / p.vp) ** 2;
    }
    if (vgs <= p.vt) return 0;
    return p.k * (vgs - p.vt) ** 2;
  };

  // Sample transfer curve
  const samples = 140;
  const curvePts = [];
  let yMaxCurve = 0;
  for (let i = 0; i <= samples; i++) {
    const x = xMin + (xMax - xMin) * (i / samples);
    const y = transferId(x);
    if (device === 'jfet' && x > 0) continue; // JFET Shockley stops at VGS = 0
    curvePts.push([x, y]);
    if (y > yMaxCurve) yMaxCurve = y;
  }

  const yMax = Math.max(1, yMaxCurve * 1.15, idq * 1.25);

  const sx = (x) => pad.l + ((x - xMin) / (xMax - xMin)) * pw;
  const sy = (y) => pad.t + ph - (y / yMax) * ph;

  // Build SVG path for transfer curve
  const curveD = curvePts
    .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`)
    .join(' ');

  // Build Bias Line points clipped to [xMin, xMax] x [0, yMax]
  let biasD = '';
  let biasLabel = '';
  if (bias === 'fixed' || (bias !== 'feedback' && rsEff === 0)) {
    const xFix = Math.max(xMin, Math.min(xMax, vgNode));
    biasD = `M ${sx(xFix).toFixed(1)} ${sy(0).toFixed(1)} L ${sx(xFix).toFixed(1)} ${sy(yMax).toFixed(1)}`;
    biasLabel = `Bias: VGS = ${fmt(vgNode)} V`;
  } else if (bias === 'feedback') {
    // ID = (VDD - VGS) / RD
    const vAtZero = p.vdd;
    const vAtYMax = p.vdd - yMax * p.rd;
    const x1 = Math.max(xMin, Math.min(xMax, vAtZero));
    const y1 = Math.max(0, Math.min(yMax, (p.vdd - x1) / p.rd));
    const x2 = Math.max(xMin, Math.min(xMax, vAtYMax));
    const y2 = Math.max(0, Math.min(yMax, (p.vdd - x2) / p.rd));
    biasD = `M ${sx(x1).toFixed(1)} ${sy(y1).toFixed(1)} L ${sx(x2).toFixed(1)} ${sy(y2).toFixed(1)}`;
    biasLabel = `Feedback: ID = (VDD - VGS)/RD`;
  } else {
    // Self-Bias or Voltage Divider: ID = (VG - VGS) / RS
    const x1 = Math.max(xMin, Math.min(xMax, vgNode));
    const y1 = Math.max(0, Math.min(yMax, (vgNode - x1) / rsEff));
    const vAtYMax = vgNode - yMax * rsEff;
    const x2 = Math.max(xMin, Math.min(xMax, vAtYMax));
    const y2 = Math.max(0, Math.min(yMax, (vgNode - x2) / rsEff));
    biasD = `M ${sx(x1).toFixed(1)} ${sy(y1).toFixed(1)} L ${sx(x2).toFixed(1)} ${sy(y2).toFixed(1)}`;
    biasLabel = bias === 'self' ? `Self-Bias: VGS = -ID·RS` : `Divider: VGS = ${fmt(vgNode)} - ID·RS`;
  }

  // Grid & ticks
  const xTicks = niceTicks(xMin, xMax, 6);
  const yTicks = niceTicks(0, yMax, 5);
  const gridX = xTicks.map((t) => `
    <line x1="${sx(t).toFixed(1)}" y1="${pad.t}" x2="${sx(t).toFixed(1)}" y2="${pad.t + ph}" stroke="#e5eef4"/>
    <text x="${sx(t).toFixed(1)}" y="${pad.t + ph + 18}" text-anchor="middle" font-size="11" fill="#486275">${fmt(t, 1)}</text>
  `).join('');
  const gridY = yTicks.map((t) => `
    <line x1="${pad.l}" y1="${sy(t).toFixed(1)}" x2="${pad.l + pw}" y2="${sy(t).toFixed(1)}" stroke="#e5eef4"/>
    <text x="${pad.l - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="11" fill="#486275">${fmt(t, 1)}</text>
  `).join('');

  // Zero VGS axis line if in range
  const zeroAxis = (xMin < 0 && xMax > 0)
    ? `<line x1="${sx(0).toFixed(1)}" y1="${pad.t}" x2="${sx(0).toFixed(1)}" y2="${pad.t + ph}" stroke="#9db2bf" stroke-dasharray="3 3"/>`
    : '';

  // Q-point marker
  const qx = sx(Math.max(xMin, Math.min(xMax, vgsq)));
  const qy = sy(Math.max(0, Math.min(yMax, idq)));
  const qColor = status === 'SATURATION' ? '#103658' : (status === 'CUTOFF' ? '#486275' : '#b45309');

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Transfer Characteristic and Bias Line">
      <rect width="${W}" height="${H}" rx="10" fill="#ffffff"/>
      ${gridX}${gridY}${zeroAxis}
      <path d="M ${pad.l} ${pad.t} V ${pad.t + ph} H ${pad.l + pw}" fill="none" stroke="#6d8696" stroke-width="1.8"/>
      <path d="${curveD}" fill="none" stroke="#087d87" stroke-width="3" stroke-linecap="round"/>
      <path d="${biasD}" fill="none" stroke="#c26d27" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="${qx.toFixed(1)}" y1="${qy.toFixed(1)}" x2="${qx.toFixed(1)}" y2="${pad.t + ph}" stroke="#7f94a3" stroke-dasharray="4 4"/>
      <line x1="${pad.l}" y1="${qy.toFixed(1)}" x2="${qx.toFixed(1)}" y2="${qy.toFixed(1)}" stroke="#7f94a3" stroke-dasharray="4 4"/>
      <circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="6.5" fill="${qColor}" stroke="#fff" stroke-width="2.5"/>
      <rect x="${Math.min(qx + 10, W - 155).toFixed(1)}" y="${Math.max(pad.t + 4, qy - 28).toFixed(1)}" width="144" height="22" rx="5" fill="#103658" opacity="0.92"/>
      <text x="${(Math.min(qx + 10, W - 155) + 72).toFixed(1)}" y="${(Math.max(pad.t + 4, qy - 28) + 15).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fff">Q (${fmt(vgsq)} V, ${fmt(idq)} mA)</text>
      <text x="${W / 2}" y="${H - 12}" text-anchor="middle" font-size="12" font-weight="700" fill="#103658">VGS (V)</text>
      <text x="18" y="${H / 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#103658" transform="rotate(-90 18 ${H / 2})">ID (mA)</text>
      <text x="${pad.l}" y="20" font-size="12" font-weight="700" fill="#087d87">● Transfer Curve</text>
      <text x="${pad.l + 125}" y="20" font-size="12" font-weight="700" fill="#c26d27">● ${biasLabel}</text>
    </svg>
  `;
}

/**
 * Graph B: DC Drain Load Line (ID vs VDS) + Q(VDSQ, IDQ) + VDS(sat)
 */
export function renderLoadLineChart(result) {
  const W = 540, H = 360;
  const pad = { l: 64, r: 26, t: 34, b: 54 };
  const pw = W - pad.l - pad.r;
  const ph = H - pad.t - pad.b;

  if (result.status === 'INVALID_INPUT') {
    return `<svg viewBox="0 0 ${W} ${H}" width="100%"><rect width="${W}" height="${H}" rx="10" fill="#fbfdff"/><text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#a65a2c" font-size="14">กรุณาตรวจสอบค่าอินพุตให้ถูกต้อง</text></svg>`;
  }

  const { params: p, idq, vdsq, vdsSat, rsEff, status } = result;
  const rTotal = p.rd + rsEff;
  const idMaxLoad = p.vdd / rTotal;

  const xMin = Math.min(0, vdsq - 0.5);
  const xMax = Math.max(p.vdd * 1.05, vdsq + 1);
  const yMax = Math.max(1, idMaxLoad * 1.15, idq * 1.25);

  const sx = (x) => pad.l + ((x - xMin) / (xMax - xMin)) * pw;
  const sy = (y) => pad.t + ph - (y / yMax) * ph;

  const xTicks = niceTicks(xMin, xMax, 6);
  const yTicks = niceTicks(0, yMax, 5);
  const gridX = xTicks.map((t) => `
    <line x1="${sx(t).toFixed(1)}" y1="${pad.t}" x2="${sx(t).toFixed(1)}" y2="${pad.t + ph}" stroke="#e5eef4"/>
    <text x="${sx(t).toFixed(1)}" y="${pad.t + ph + 18}" text-anchor="middle" font-size="11" fill="#486275">${fmt(t, 1)}</text>
  `).join('');
  const gridY = yTicks.map((t) => `
    <line x1="${pad.l}" y1="${sy(t).toFixed(1)}" x2="${pad.l + pw}" y2="${sy(t).toFixed(1)}" stroke="#e5eef4"/>
    <text x="${pad.l - 8}" y="${sy(t) + 4}" text-anchor="end" font-size="11" fill="#486275">${fmt(t, 1)}</text>
  `).join('');

  // Ohmic region shading (0 <= VDS < VDS_sat)
  let satZone = '';
  if (vdsSat > 0 && status !== 'CUTOFF') {
    const satX = sx(Math.min(xMax, vdsSat));
    const zeroX = sx(0);
    satZone = `
      <rect x="${zeroX.toFixed(1)}" y="${pad.t}" width="${Math.max(0, satX - zeroX).toFixed(1)}" height="${ph}" fill="#f59e0b" opacity="0.10"/>
      <line x1="${satX.toFixed(1)}" y1="${pad.t}" x2="${satX.toFixed(1)}" y2="${pad.t + ph}" stroke="#b45309" stroke-width="1.6" stroke-dasharray="5 4"/>
      <text x="${(satX + 5).toFixed(1)}" y="${pad.t + 16}" font-size="10.5" font-weight="700" fill="#b45309">VDS(sat) = ${fmt(vdsSat)} V</text>
    `;
  }

  const qx = sx(Math.max(xMin, Math.min(xMax, vdsq)));
  const qy = sy(Math.max(0, Math.min(yMax, idq)));
  const qColor = status === 'SATURATION' ? '#103658' : (status === 'CUTOFF' ? '#486275' : '#b45309');

  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="DC Drain Load Line">
      <rect width="${W}" height="${H}" rx="10" fill="#ffffff"/>
      ${gridX}${gridY}${satZone}
      <path d="M ${pad.l} ${pad.t} V ${pad.t + ph} H ${pad.l + pw}" fill="none" stroke="#6d8696" stroke-width="1.8"/>
      <line x1="${sx(0).toFixed(1)}" y1="${sy(idMaxLoad).toFixed(1)}" x2="${sx(p.vdd).toFixed(1)}" y2="${sy(0).toFixed(1)}" stroke="#3b6998" stroke-width="3" stroke-linecap="round"/>
      <line x1="${qx.toFixed(1)}" y1="${qy.toFixed(1)}" x2="${qx.toFixed(1)}" y2="${pad.t + ph}" stroke="#7f94a3" stroke-dasharray="4 4"/>
      <line x1="${pad.l}" y1="${qy.toFixed(1)}" x2="${qx.toFixed(1)}" y2="${qy.toFixed(1)}" stroke="#7f94a3" stroke-dasharray="4 4"/>
      <circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="6.5" fill="${qColor}" stroke="#fff" stroke-width="2.5"/>
      <rect x="${Math.min(qx + 10, W - 155).toFixed(1)}" y="${Math.max(pad.t + 4, qy - 28).toFixed(1)}" width="144" height="22" rx="5" fill="#103658" opacity="0.92"/>
      <text x="${(Math.min(qx + 10, W - 155) + 72).toFixed(1)}" y="${(Math.max(pad.t + 4, qy - 28) + 15).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fff">Q (${fmt(vdsq)} V, ${fmt(idq)} mA)</text>
      <text x="${W / 2}" y="${H - 12}" text-anchor="middle" font-size="12" font-weight="700" fill="#103658">VDS (V)</text>
      <text x="18" y="${H / 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#103658" transform="rotate(-90 18 ${H / 2})">ID (mA)</text>
      <text x="${pad.l}" y="20" font-size="12" font-weight="700" fill="#3b6998">● Load Line: VDS = ${fmt(p.vdd, 1)} - ${fmt(rTotal, 2)}·ID</text>
    </svg>
  `;
}
