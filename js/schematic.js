/**
 * Dynamic SVG Circuit Schematic Generator
 * Draws distinct IEEE/textbook symbols for N-channel JFET, d-MOSFET, and e-MOSFET
 * with the exact bias topology (Fixed, Self, Voltage-Divider, Drain Feedback).
 */

function fmt(v, d = 2) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  return (Math.abs(v) < 1e-12 ? 0 : v).toFixed(d);
}

function resistorV(x, yTop, label, valueText) {
  // 50px tall vertical resistor from yTop to yTop + 50
  const y1 = yTop + 8;
  const y2 = yTop + 42;
  const mid = (y1 + y2) / 2;
  const pts = [
    `${x},${yTop}`,
    `${x},${y1}`,
    `${x - 6},${y1 + 3}`,
    `${x + 6},${y1 + 9}`,
    `${x - 6},${y1 + 15}`,
    `${x + 6},${y1 + 21}`,
    `${x - 6},${y1 + 27}`,
    `${x + 6},${y1 + 31}`,
    `${x},${y2}`,
    `${x},${yTop + 50}`,
  ].join(' ');
  return `
    <polyline points="${pts}" fill="none" stroke="#103658" stroke-width="2" stroke-linejoin="round"/>
    <text x="${x + 11}" y="${mid - 3}" font-size="12" font-weight="700" fill="#103658">${label}</text>
    <text x="${x + 11}" y="${mid + 12}" font-size="11" fill="#486275">${valueText}</text>
  `;
}

function resistorH(xLeft, y, label, valueText) {
  // 50px wide horizontal resistor from xLeft to xLeft + 50
  const x1 = xLeft + 8;
  const pts = [
    `${xLeft},${y}`,
    `${x1},${y}`,
    `${x1 + 3},${y - 6}`,
    `${x1 + 9},${y + 6}`,
    `${x1 + 15},${y - 6}`,
    `${x1 + 21},${y + 6}`,
    `${x1 + 27},${y - 6}`,
    `${x1 + 31},${y + 6}`,
    `${xLeft + 42},${y}`,
    `${xLeft + 50},${y}`,
  ].join(' ');
  return `
    <polyline points="${pts}" fill="none" stroke="#103658" stroke-width="2" stroke-linejoin="round"/>
    <text x="${xLeft + 25}" y="${y - 11}" font-size="11.5" font-weight="700" fill="#103658" text-anchor="middle">${label} ${valueText}</text>
  `;
}

function groundSymbol(x, y) {
  return `
    <line x1="${x}" y1="${y}" x2="${x}" y2="${y + 10}" stroke="#103658" stroke-width="2"/>
    <line x1="${x - 12}" y1="${y + 10}" x2="${x + 12}" y2="${y + 10}" stroke="#103658" stroke-width="2.2"/>
    <line x1="${x - 8}" y1="${y + 15}" x2="${x + 8}" y2="${y + 15}" stroke="#103658" stroke-width="1.8"/>
    <line x1="${x - 4}" y1="${y + 20}" x2="${x + 4}" y2="${y + 20}" stroke="#103658" stroke-width="1.5"/>
  `;
}

function fetSymbol(device, cx, cy) {
  // Gate terminal arrives at (cx - 28, cy)
  // Drain terminal exits at (cx + 12, cy - 22)
  // Source terminal exits at (cx + 12, cy + 22)
  const circle = `<circle cx="${cx}" cy="${cy}" r="24" fill="#f8fbfd" stroke="#103658" stroke-width="2"/>`;
  const labels = `
    <text x="${cx + 18}" y="${cy - 20}" font-size="10.5" font-weight="700" fill="#07766e">D</text>
    <text x="${cx - 32}" y="${cy - 6}" font-size="10.5" font-weight="700" fill="#07766e">G</text>
    <text x="${cx + 18}" y="${cy + 28}" font-size="10.5" font-weight="700" fill="#07766e">S</text>
  `;

  if (device === 'jfet') {
    // N-channel JFET: solid vertical channel bar, arrow on Gate pointing IN (to channel)
    return `
      ${circle}
      <line x1="${cx - 28}" y1="${cy}" x2="${cx - 6}" y2="${cy}" stroke="#103658" stroke-width="2"/>
      <polygon points="${cx - 6},${cy} ${cx - 14},${cy - 4.5} ${cx - 14},${cy + 4.5}" fill="#103658"/>
      <line x1="${cx - 5}" y1="${cy - 16}" x2="${cx - 5}" y2="${cy + 16}" stroke="#103658" stroke-width="3"/>
      <polyline points="${cx - 5},${cy - 11} ${cx + 12},${cy - 11} ${cx + 12},${cy - 24}" fill="none" stroke="#103658" stroke-width="2"/>
      <polyline points="${cx - 5},${cy + 11} ${cx + 12},${cy + 11} ${cx + 12},${cy + 24}" fill="none" stroke="#103658" stroke-width="2"/>
      ${labels}
    `;
  }

  if (device === 'dmosfet') {
    // N-channel Depletion MOSFET: insulated gate, solid channel bar, substrate arrow pointing IN
    return `
      ${circle}
      <polyline points="${cx - 28},${cy} ${cx - 11},${cy}" fill="none" stroke="#103658" stroke-width="2"/>
      <line x1="${cx - 11}" y1="${cy - 14}" x2="${cx - 11}" y2="${cy + 14}" stroke="#103658" stroke-width="2"/>
      <line x1="${cx - 5}" y1="${cy - 16}" x2="${cx - 5}" y2="${cy + 16}" stroke="#103658" stroke-width="3"/>
      <polyline points="${cx - 5},${cy - 11} ${cx + 12},${cy - 11} ${cx + 12},${cy - 24}" fill="none" stroke="#103658" stroke-width="2"/>
      <polyline points="${cx - 5},${cy + 11} ${cx + 12},${cy + 11} ${cx + 12},${cy + 24}" fill="none" stroke="#103658" stroke-width="2"/>
      <line x1="${cx - 5}" y1="${cy}" x2="${cx + 12}" y2="${cy}" stroke="#103658" stroke-width="1.8"/>
      <line x1="${cx + 12}" y1="${cy}" x2="${cx + 12}" y2="${cy + 11}" stroke="#103658" stroke-width="1.8"/>
      <polygon points="${cx - 4},${cy} ${cx + 3},${cy - 4} ${cx + 3},${cy + 4}" fill="#103658"/>
      ${labels}
    `;
  }

  // N-channel Enhancement MOSFET: insulated gate, 3 broken channel segments, substrate arrow pointing IN
  return `
    ${circle}
    <polyline points="${cx - 28},${cy} ${cx - 11},${cy}" fill="none" stroke="#103658" stroke-width="2"/>
    <line x1="${cx - 11}" y1="${cy - 14}" x2="${cx - 11}" y2="${cy + 14}" stroke="#103658" stroke-width="2"/>
    <line x1="${cx - 5}" y1="${cy - 15}" x2="${cx - 5}" y2="${cy - 7}" stroke="#103658" stroke-width="2.8"/>
    <line x1="${cx - 5}" y1="${cy - 4}" x2="${cx - 5}" y2="${cy + 4}" stroke="#103658" stroke-width="2.8"/>
    <line x1="${cx - 5}" y1="${cy + 7}" x2="${cx - 5}" y2="${cy + 15}" stroke="#103658" stroke-width="2.8"/>
    <polyline points="${cx - 5},${cy - 11} ${cx + 12},${cy - 11} ${cx + 12},${cy - 24}" fill="none" stroke="#103658" stroke-width="2"/>
    <polyline points="${cx - 5},${cy + 11} ${cx + 12},${cy + 11} ${cx + 12},${cy + 24}" fill="none" stroke="#103658" stroke-width="2"/>
    <line x1="${cx - 5}" y1="${cy}" x2="${cx + 12}" y2="${cy}" stroke="#103658" stroke-width="1.8"/>
    <line x1="${cx + 12}" y1="${cy}" x2="${cx + 12}" y2="${cy + 11}" stroke="#103658" stroke-width="1.8"/>
    <polygon points="${cx - 4},${cy} ${cx + 3},${cy - 4} ${cx + 3},${cy + 4}" fill="#103658"/>
    ${labels}
  `;
}

export function renderSchematicSvg(result) {
  const { device, bias, params: p, vgNode, vdNode, vsNode, isModelValid, status } = result;
  const cx = 215;
  const cy = 155;
  const drainX = cx + 12; // 227
  const gateX = cx - 28;  // 187

  let extra = '';

  // Supply VDD rail & RD
  extra += `
    <circle cx="${drainX}" cy="34" r="4" fill="#103658"/>
    <text x="${drainX}" y="22" font-size="12.5" font-weight="700" fill="#103658" text-anchor="middle">VDD = ${fmt(p.vdd, 1)} V</text>
    <line x1="${drainX}" y1="34" x2="${drainX}" y2="54" stroke="#103658" stroke-width="2"/>
    ${resistorV(drainX, 54, 'RD', `${fmt(p.rd, 2)} kΩ`)}
    <line x1="${drainX}" y1="104" x2="${drainX}" y2="${cy - 24}" stroke="#103658" stroke-width="2"/>
    <circle cx="${drainX}" cy="118" r="3" fill="#07766e"/>
  `;

  // Source branch
  if ((bias === 'self' || bias === 'divider') && p.rs > 0) {
    extra += `
      <line x1="${drainX}" y1="${cy + 24}" x2="${drainX}" y2="195" stroke="#103658" stroke-width="2"/>
      ${resistorV(drainX, 195, 'RS', `${fmt(p.rs, 2)} kΩ`)}
      ${groundSymbol(drainX, 245)}
    `;
  } else {
    extra += `
      <line x1="${drainX}" y1="${cy + 24}" x2="${drainX}" y2="235" stroke="#103658" stroke-width="2"/>
      ${groundSymbol(drainX, 235)}
    `;
  }

  // Gate branch
  if (bias === 'fixed') {
    extra += `
      <line x1="86" y1="${cy}" x2="${gateX}" y2="${cy}" stroke="#103658" stroke-width="2"/>
      <circle cx="86" cy="${cy}" r="4.5" fill="#07766e"/>
      <text x="76" y="${cy - 8}" font-size="12" font-weight="700" fill="#103658" text-anchor="end">VG</text>
      <text x="76" y="${cy + 10}" font-size="11.5" fill="#07766e" text-anchor="end">${fmt(p.vg, 2)} V</text>
    `;
  } else if (bias === 'self') {
    extra += `
      <line x1="120" y1="${cy}" x2="${gateX}" y2="${cy}" stroke="#103658" stroke-width="2"/>
      ${resistorV(120, cy, 'RG', `${fmt(p.rg ?? 1000, 0)} kΩ`)}
      ${groundSymbol(120, cy + 50)}
    `;
  } else if (bias === 'divider') {
    extra += `
      <line x1="100" y1="34" x2="${drainX}" y2="34" stroke="#103658" stroke-width="2"/>
      <line x1="100" y1="34" x2="100" y2="75" stroke="#103658" stroke-width="2"/>
      ${resistorV(100, 75, 'R1', `${fmt(p.r1, 0)} kΩ`)}
      <line x1="100" y1="125" x2="100" y2="${cy}" stroke="#103658" stroke-width="2"/>
      <circle cx="100" cy="${cy}" r="3.2" fill="#103658"/>
      <line x1="100" y1="${cy}" x2="${gateX}" y2="${cy}" stroke="#103658" stroke-width="2"/>
      <line x1="100" y1="${cy}" x2="100" y2="185" stroke="#103658" stroke-width="2"/>
      ${resistorV(100, 185, 'R2', `${fmt(p.r2, 0)} kΩ`)}
      ${groundSymbol(100, 235)}
    `;
  } else if (bias === 'feedback') {
    extra += `
      <line x1="120" y1="118" x2="${drainX}" y2="118" stroke="#103658" stroke-width="2"/>
      ${resistorH(120, 118, 'RG', `${fmt(p.rg ?? 1000, 0)} kΩ`)}
      <line x1="120" y1="118" x2="120" y2="${cy}" stroke="#103658" stroke-width="2"/>
      <line x1="120" y1="${cy}" x2="${gateX}" y2="${cy}" stroke="#103658" stroke-width="2"/>
    `;
  }

  // Live Node Voltage Badges
  let nodeOverlay = '';
  if (status !== 'INVALID_INPUT') {
    nodeOverlay = `
      <g font-size="11" font-weight="700">
        <rect x="255" y="104" width="84" height="22" rx="5" fill="#eaf6f2" stroke="#79b5a5"/>
        <text x="297" y="119" fill="#135949" text-anchor="middle">VD = ${fmt(vdNode)} V</text>

        <rect x="255" y="182" width="84" height="22" rx="5" fill="#eef5ff" stroke="#8ab0d3"/>
        <text x="297" y="197" fill="#103658" text-anchor="middle">VS = ${fmt(vsNode)} V</text>

        <rect x="14" y="${cy + 32}" width="84" height="22" rx="5" fill="#fff7ed" stroke="#d8a273"/>
        <text x="56" y="${cy + 47}" fill="#8a4b1e" text-anchor="middle">VG = ${fmt(vgNode)} V</text>
      </g>
    `;
  }

  const symbolLabel =
    device === 'jfet' ? 'N-Channel JFET' :
    device === 'dmosfet' ? 'N-Channel d-MOSFET' : 'N-Channel e-MOSFET';

  return `
    <svg viewBox="0 0 360 280" width="100%" role="img" aria-label="Circuit Schematic ${symbolLabel}">
      <rect width="360" height="280" rx="10" fill="#fbfdff"/>
      ${extra}
      ${fetSymbol(device, cx, cy)}
      ${nodeOverlay}
      <text x="14" y="268" font-size="11" fill="#486275">${symbolLabel} · ${bias.toUpperCase()} (${isModelValid ? 'Valid' : 'Check Region'})</text>
    </svg>
  `;
}
