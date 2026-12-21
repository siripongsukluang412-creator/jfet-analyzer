/**
 * FET DC Bias & Q-Point Solver (N-channel JFET, d-MOSFET, e-MOSFET)
 * Lab 06 -- ENG29 2121 -- jfet-analyzer
 *
 * Unit contract (no silent conversions):
 *   VDD, VG, VP, VT, VGS, VDS, VG_node, VS_node, VD_node : V
 *   RD, RS, RG, R1, R2                                   : kOhm
 *   IDSS, ID, IDQ                                        : mA   (1 mA * 1 kOhm = 1 V)
 *   K (e-MOSFET transconductance parameter)              : mA/V^2
 */

export const DEVICES = {
  jfet: {
    id: 'jfet',
    name: 'JFET (N-channel)',
    shortName: 'JFET',
    modelName: 'Shockley Transfer Model',
    equationHtml: 'I<sub>D</sub> = I<sub>DSS</sub> (1 &minus; V<sub>GS</sub> / V<sub>P</sub>)<sup>2</sup>',
    supportedBiases: ['fixed', 'self', 'divider'],
  },
  dmosfet: {
    id: 'dmosfet',
    name: 'd-MOSFET (N-channel)',
    shortName: 'd-MOSFET',
    modelName: 'Shockley Transfer Model (Depletion + Enhancement)',
    equationHtml: 'I<sub>D</sub> = I<sub>DSS</sub> (1 &minus; V<sub>GS</sub> / V<sub>P</sub>)<sup>2</sup>',
    supportedBiases: ['fixed', 'self', 'divider'],
  },
  emosfet: {
    id: 'emosfet',
    name: 'e-MOSFET (N-channel)',
    shortName: 'e-MOSFET',
    modelName: 'Threshold Square-Law Model',
    equationHtml: 'I<sub>D</sub> = K (V<sub>GS</sub> &minus; V<sub>T</sub>)<sup>2</sup>',
    supportedBiases: ['fixed', 'divider', 'feedback'],
  },
};

export const BIASES = {
  fixed: { id: 'fixed', name: 'Fixed Bias' },
  self: { id: 'self', name: 'Self-Bias' },
  divider: { id: 'divider', name: 'Voltage-Divider Bias' },
  feedback: { id: 'feedback', name: 'Drain-to-Gate Feedback Bias' },
};

export const CASE_CODES = {
  'jfet:fixed': 'EE01',
  'jfet:self': 'EE02',
  'jfet:divider': 'EE03',
  'dmosfet:fixed': 'EE04',
  'dmosfet:self': 'EE05',
  'dmosfet:divider': 'EE06',
  'emosfet:fixed': 'EE07',
  'emosfet:divider': 'EE08',
  'emosfet:feedback': 'EE09',
};

export const PRESETS = [
  {
    code: 'EE01',
    label: 'EE01 · JFET Fixed Bias',
    device: 'jfet',
    bias: 'fixed',
    note: 'N-channel JFET Fixed Bias (VG = -1.5 V, RS = 0 kΩ)',
    params: { vdd: 15, rd: 2, rs: 0, rg: 1000, r1: 400, r2: 100, vg: -1.5, idss: 8, vp: -4, vt: 2, k: 1 },
  },
  {
    code: 'EE02',
    label: 'EE02 · JFET Self-Bias',
    device: 'jfet',
    bias: 'self',
    note: 'ค่ามาตรฐาน Lab 05/06: VGSQ = -2 V, IDQ = 2 mA, VDSQ = 9 V',
    params: { vdd: 15, rd: 2, rs: 1, rg: 1000, r1: 400, r2: 100, vg: 0, idss: 8, vp: -4, vt: 2, k: 1 },
  },
  {
    code: 'EE03',
    label: 'EE03 · JFET Voltage Divider',
    device: 'jfet',
    bias: 'divider',
    note: 'VG = 3 V จาก Divider, เลือกรากที่ให้ VGS = -1.127 V (IDQ = 4.127 mA)',
    params: { vdd: 15, rd: 1, rs: 1, rg: 1000, r1: 400, r2: 100, vg: 0, idss: 8, vp: -4, vt: 2, k: 1 },
  },
  {
    code: 'EE04',
    label: 'EE04 · d-MOSFET Fixed (+VGS)',
    device: 'dmosfet',
    bias: 'fixed',
    note: 'd-MOSFET ทำงานที่ VGS = +1 V ได้ (IDQ = 12.5 mA)',
    params: { vdd: 15, rd: 0.5, rs: 0, rg: 1000, r1: 400, r2: 100, vg: 1, idss: 8, vp: -4, vt: 2, k: 1 },
  },
  {
    code: 'EE05',
    label: 'EE05 · d-MOSFET Self-Bias',
    device: 'dmosfet',
    bias: 'self',
    note: 'Source Resistor Feedback (VG = 0 V, VGS = -ID·RS)',
    params: { vdd: 15, rd: 2, rs: 1, rg: 1000, r1: 400, r2: 100, vg: 0, idss: 8, vp: -4, vt: 2, k: 1 },
  },
  {
    code: 'EE06',
    label: 'EE06 · d-MOSFET Voltage Divider',
    device: 'dmosfet',
    bias: 'divider',
    note: 'VG = 3 V, RS = 0.2 kΩ → ทำงานในโหมด Enhancement (VGS > 0 V)',
    params: { vdd: 15, rd: 0.5, rs: 0.2, rg: 1000, r1: 400, r2: 100, vg: 0, idss: 8, vp: -4, vt: 2, k: 1 },
  },
  {
    code: 'EE07',
    label: 'EE07 · e-MOSFET Fixed Bias',
    device: 'emosfet',
    bias: 'fixed',
    note: 'VG = +4 V > VT = 2 V → IDQ = 4 mA; ลองลด VG ≤ 2 V เพื่อดู Cutoff',
    params: { vdd: 15, rd: 2, rs: 0, rg: 1000, r1: 200, r2: 100, vg: 4, idss: 8, vp: -4, vt: 2, k: 1 },
  },
  {
    code: 'EE08',
    label: 'EE08 · e-MOSFET Voltage Divider',
    device: 'emosfet',
    bias: 'divider',
    note: 'VG = 5 V, RS = 0.5 kΩ → IDQ = 2.0 mA, VGSQ = 4.0 V, VDSQ = 10.0 V',
    params: { vdd: 15, rd: 2, rs: 0.5, rg: 1000, r1: 200, r2: 100, vg: 0, idss: 8, vp: -4, vt: 2, k: 0.5 },
  },
  {
    code: 'EE09',
    label: 'EE09 · e-MOSFET Drain Feedback',
    device: 'emosfet',
    bias: 'feedback',
    note: 'VG ≈ VD = VDD - ID·RD → IDQ = 4.0 mA, VGSQ = VDSQ = 4.0 V',
    params: { vdd: 12, rd: 2, rs: 0, rg: 1000, r1: 200, r2: 100, vg: 0, idss: 8, vp: -4, vt: 2, k: 1 },
  },
];

function isFiniteNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function fmt(v, digits = 3) {
  if (!isFiniteNum(v)) return '—';
  const cleaned = Math.abs(v) < 1e-12 ? 0 : v;
  return cleaned.toFixed(digits);
}

/**
 * Validate input parameters for the selected device & bias method.
 * Returns null if valid, or an error string if invalid.
 */
export function validateInputs(device, bias, p) {
  if (!DEVICES[device]) return `ไม่รู้จักชนิดอุปกรณ์: ${device}`;
  if (!DEVICES[device].supportedBiases.includes(bias)) {
    return `${DEVICES[device].name} ใน Lab 06 ไม่รองรับวงจร ${BIASES[bias]?.name ?? bias}`;
  }

  const required = ['vdd', 'rd'];
  if (bias === 'self' || bias === 'divider') required.push('rs');
  if (bias === 'fixed') required.push('vg');
  if (bias === 'divider') required.push('r1', 'r2');
  if (device === 'jfet' || device === 'dmosfet') required.push('idss', 'vp');
  if (device === 'emosfet') required.push('vt', 'k');

  for (const key of required) {
    if (!isFiniteNum(p[key])) return `ค่าพารามิเตอร์ ${key.toUpperCase()} ต้องเป็นตัวเลขจำกัด`;
  }

  if (p.vdd <= 0) return `VDD ต้องมากกว่า 0 V (ได้รับ ${p.vdd} V)`;
  if (p.rd <= 0) return `RD ต้องมากกว่า 0 kΩ (ได้รับ ${p.rd} kΩ)`;
  if ((bias === 'self' || bias === 'divider') && p.rs < 0) {
    return `RS ต้องมากกว่าหรือเท่ากับ 0 kΩ (ได้รับ ${p.rs} kΩ)`;
  }
  if (bias === 'self' && p.rs === 0 && device === 'jfet') {
    // RS = 0 in self-bias is valid mathematically (ID = IDSS, VGS = 0)
  }
  if (bias === 'divider') {
    if (p.r1 <= 0 || p.r2 <= 0) return `R1 และ R2 ต้องมากกว่า 0 kΩ`;
  }
  if (isFiniteNum(p.rg) && p.rg <= 0) {
    return `RG ต้องมากกว่า 0 kΩ`;
  }

  if (device === 'jfet' || device === 'dmosfet') {
    if (p.idss <= 0) return `IDSS ต้องมากกว่า 0 mA (ได้รับ ${p.idss} mA)`;
    if (p.vp >= 0) return `VP (VGS(off)) สำหรับ N-channel ต้องน้อยกว่า 0 V (ได้รับ ${p.vp} V)`;
  } else {
    if (p.vt <= 0) return `VT สำหรับ N-channel e-MOSFET ต้องมากกว่า 0 V (ได้รับ ${p.vt} V)`;
    if (p.k <= 0) return `K ต้องมากกว่า 0 mA/V² (ได้รับ ${p.k} mA/V²)`;
  }
  return null;
}

/**
 * Independent bisection cross-check for monotonic transfer/bias intersection.
 */
function bisectRoot(fn, lo, hi, tol = 1e-9, maxIter = 100) {
  let fLo = fn(lo);
  let fHi = fn(hi);
  if (!isFiniteNum(fLo) || !isFiniteNum(fHi) || fLo * fHi > 0) return null;
  for (let i = 0; i < maxIter; i++) {
    const mid = 0.5 * (lo + hi);
    const fMid = fn(mid);
    if (Math.abs(fMid) < tol || 0.5 * (hi - lo) < tol) return mid;
    if (fLo * fMid <= 0) {
      hi = mid;
      fHi = fMid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }
  return 0.5 * (lo + hi);
}

/**
 * Solve the DC Q-point for any of the 9 supported EE01-EE09 configurations.
 */
export function solveFetBias(device, bias, rawParams) {
  const p = { ...rawParams };
  const caseCode = CASE_CODES[`${device}:${bias}`] || 'CUSTOM';
  const validationError = validateInputs(device, bias, p);

  if (validationError) {
    return {
      caseCode,
      device,
      bias,
      params: p,
      status: 'INVALID_INPUT',
      statusLabel: 'INPUT INVALID',
      isModelValid: false,
      reason: validationError,
      steps: [`ตรวจพบค่าอินพุตไม่ถูกต้อง: ${validationError}`],
    };
  }

  // Effective RS for each bias topology
  const rsEff = (bias === 'fixed' || bias === 'feedback') ? 0 : p.rs;
  let vgNode = 0;
  if (bias === 'fixed') vgNode = p.vg;
  else if (bias === 'self') vgNode = 0;
  else if (bias === 'divider') vgNode = p.vdd * (p.r2 / (p.r1 + p.r2));

  let idq = 0;
  let vgsq = 0;
  let vdsq = 0;
  let vdsSat = 0;
  let rootsInfo = null;
  let crossCheckId = null;
  let isCutoff = false;
  const steps = [];

  if (device === 'jfet' || device === 'dmosfet') {
    const { idss, vp, vdd, rd } = p;
    steps.push(`1) แบบจำลองอุปกรณ์ (${DEVICES[device].shortName}): ID = IDSS · (1 - VGS/VP)² = ${fmt(idss)} · (1 - VGS/(${fmt(vp)}))² mA`);

    if (bias === 'fixed') {
      vgsq = vgNode;
      steps.push(`2) สมการไบอัส (Fixed Bias): VGS = VG = ${fmt(vgsq)} V (RS = 0 kΩ)`);
      if (vgsq <= vp) {
        isCutoff = true;
        idq = 0;
        steps.push(`3) ตรวจสอบ Cutoff: VGS (${fmt(vgsq)} V) ≤ VP (${fmt(vp)} V) → อุปกรณ์หยุดนำกระแส (ID = 0 mA)`);
      } else {
        idq = idss * (1 - vgsq / vp) ** 2;
        steps.push(`3) คำนวณกระแส Drain: ID = ${fmt(idss)} · (1 - (${fmt(vgsq)})/(${fmt(vp)}))² = ${fmt(idq)} mA`);
      }
    } else {
      // Self-Bias (vgNode = 0) or Voltage Divider (vgNode = VDD*R2/(R1+R2))
      if (bias === 'self') {
        steps.push(`2) สมการไบอัส (Self-Bias): VG = 0 V (IG ≈ 0 ผ่าน RG), VGS = -ID · RS = -${fmt(rsEff)}·ID`);
      } else {
        steps.push(`2) สมการไบอัส (Voltage Divider): VG = ${fmt(vdd)}·${fmt(p.r2, 1)}/(${fmt(p.r1, 1)}+${fmt(p.r2, 1)}) = ${fmt(vgNode)} V, VGS = ${fmt(vgNode)} - ${fmt(rsEff)}·ID`);
      }

      const k = 1 - vgNode / vp; // > 0 iff vgNode > vp
      if (k <= 0) {
        isCutoff = true;
        idq = 0;
        vgsq = vgNode;
        steps.push(`3) ตรวจสอบ Cutoff: ที่ ID = 0 mA, VGS = VG = ${fmt(vgNode)} V ≤ VP (${fmt(vp)} V) → Cutoff (ID = 0 mA)`);
      } else if (rsEff === 0) {
        vgsq = vgNode;
        idq = idss * k * k;
        steps.push(`3) กรณี RS = 0 kΩ: VGS = ${fmt(vgsq)} V → ID = ${fmt(idq)} mA`);
      } else {
        const a = rsEff / Math.abs(vp);
        const A = idss * a * a;
        const B = -(2 * idss * k * a + 1);
        const C = idss * k * k;
        const disc = B * B - 4 * A * C;
        const sqrtD = Math.sqrt(Math.max(0, disc));
        const r1 = (-B - sqrtD) / (2 * A);
        const r2 = (-B + sqrtD) / (2 * A);
        const idMax = (vgNode - vp) / rsEff;

        idq = r1;
        vgsq = vgNode - idq * rsEff;
        rootsInfo = {
          A, B, C, r1, r2,
          vgs1: vgNode - r1 * rsEff,
          vgs2: vgNode - r2 * rsEff,
          boundLabel: `0 ≤ ID ≤ ${fmt(idMax)} mA (เพื่อให้ VGS ≥ VP)`,
        };

        crossCheckId = bisectRoot(
          (id) => idss * (1 - (vgNode - id * rsEff) / vp) ** 2 - id,
          0,
          idMax
        );

        steps.push(
          `3) แก้สมการกำลังสอง: ${fmt(A, 4)}·ID² + (${fmt(B, 4)})·ID + ${fmt(C, 4)} = 0`
        );
        steps.push(
          `   รากที่ 1: ID = ${fmt(r1)} mA → VGS = ${fmt(rootsInfo.vgs1)} V (≥ VP = ${fmt(vp)} V → Physical Root ✓)`
        );
        steps.push(
          `   รากที่ 2: ID = ${fmt(r2)} mA → VGS = ${fmt(rootsInfo.vgs2)} V (< VP = ${fmt(vp)} V → Non-physical ✗)`
        );
      }
    }

    const vsNode = idq * rsEff;
    const vdNode = vdd - idq * rd;
    vdsq = vdNode - vsNode;
    vdsSat = isCutoff ? 0 : (vgsq - vp);

    steps.push(
      `4) แรงดัน Node: VS = ${fmt(vsNode)} V, VD = ${fmt(vdNode)} V, VG = ${fmt(vgNode)} V, VDS = ${fmt(vdsq)} V`
    );

    // Region & model limit checks
    if (isCutoff) {
      return {
        caseCode, device, bias, params: p,
        status: 'CUTOFF',
        statusLabel: 'CUTOFF (ID = 0 mA)',
        isModelValid: true,
        idq, vgsq, vdsq, vdsSat,
        vgNode, vsNode, vdNode, rsEff,
        rootsInfo, crossCheckId, steps,
        reason: `VGS (${fmt(vgsq)} V) ≤ VP (${fmt(vp)} V) อุปกรณ์อยู่ในย่าน Cutoff กระแส Drain เป็นศูนย์`,
      };
    }

    if (device === 'jfet' && vgsq > 0) {
      return {
        caseCode, device, bias, params: p,
        status: 'MODEL_UNSATISFIABLE',
        statusLabel: 'MODEL WARNING (VGS > 0 V)',
        isModelValid: false,
        idq, vgsq, vdsq, vdsSat,
        vgNode, vsNode, vdNode, rsEff,
        rootsInfo, crossCheckId, steps,
        reason: `JFET ชนิด N-channel มี VGS = ${fmt(vgsq)} V > 0 V (Gate-Source Forward Bias) ซึ่งอยู่นอกขอบเขตสมการ Shockley (ต้องใช้ VP ≤ VGS ≤ 0 V)`,
      };
    }

    steps.push(
      `5) ตรวจย่าน Saturation: VDS (${fmt(vdsq)} V) ${vdsq >= vdsSat ? '≥' : '<'} VDS(sat) = VGS - VP = ${fmt(vdsSat)} V`
    );

    if (vdsq < vdsSat) {
      return {
        caseCode, device, bias, params: p,
        status: 'MODEL_UNSATISFIABLE',
        statusLabel: 'OHMIC / MODEL UNSATISFIABLE',
        isModelValid: false,
        idq, vgsq, vdsq, vdsSat,
        vgNode, vsNode, vdNode, rsEff,
        rootsInfo, crossCheckId, steps,
        reason: `VDS (${fmt(vdsq)} V) < VDS(sat) (${fmt(vdsSat)} V) วงจรตกอยู่ในย่าน Ohmic/Triode (หรือ VDD ต่ำเกินไป) สมการ Shockley ย่าน Saturation ไม่สามารถรับรองจุด Q นี้ได้`,
      };
    }

    return {
      caseCode, device, bias, params: p,
      status: 'SATURATION',
      statusLabel: 'SATURATION (MODEL VALID)',
      isModelValid: true,
      idq, vgsq, vdsq, vdsSat,
      vgNode, vsNode, vdNode, rsEff,
      rootsInfo, crossCheckId, steps,
      reason: `จุดทำงานอยู่ในย่าน Saturation (VDS = ${fmt(vdsq)} V ≥ VDS(sat) = ${fmt(vdsSat)} V)${device === 'dmosfet' && vgsq > 0 ? ' โดยทำงานในโหมด Enhancement (VGS > 0 V) ของ d-MOSFET' : ''}`,
    };
  }

  // ==================== e-MOSFET ====================
  const { vt, k, vdd, rd } = p;
  steps.push(`1) แบบจำลองอุปกรณ์ (e-MOSFET): ID = K · (VGS - VT)² = ${fmt(k)} · (VGS - ${fmt(vt)})² mA (เมื่อ VGS > VT)`);

  if (bias === 'fixed') {
    vgsq = vgNode;
    steps.push(`2) สมการไบอัส (Fixed Bias): VGS = VG = ${fmt(vgsq)} V`);
    if (vgsq <= vt) {
      isCutoff = true;
      idq = 0;
      steps.push(`3) ตรวจสอบ Cutoff: VGS (${fmt(vgsq)} V) ≤ VT (${fmt(vt)} V) → Cutoff (ID = 0 mA)`);
    } else {
      idq = k * (vgsq - vt) ** 2;
      steps.push(`3) คำนวณกระแส Drain: ID = ${fmt(k)} · (${fmt(vgsq)} - ${fmt(vt)})² = ${fmt(idq)} mA`);
    }
  } else if (bias === 'divider') {
    steps.push(`2) สมการไบอัส (Voltage Divider): VG = ${fmt(vdd)}·${fmt(p.r2, 1)}/(${fmt(p.r1, 1)}+${fmt(p.r2, 1)}) = ${fmt(vgNode)} V, VGS = ${fmt(vgNode)} - ${fmt(rsEff)}·ID`);
    if (vgNode <= vt) {
      isCutoff = true;
      idq = 0;
      vgsq = vgNode;
      steps.push(`3) ตรวจสอบ Cutoff: ที่ ID = 0 mA, VGS = VG = ${fmt(vgNode)} V ≤ VT (${fmt(vt)} V) → Cutoff (ID = 0 mA)`);
    } else if (rsEff === 0) {
      vgsq = vgNode;
      idq = k * (vgsq - vt) ** 2;
      steps.push(`3) กรณี RS = 0 kΩ: VGS = ${fmt(vgsq)} V → ID = ${fmt(idq)} mA`);
    } else {
      const d = vgNode - vt;
      const A = k * rsEff * rsEff;
      const B = -(2 * k * d * rsEff + 1);
      const C = k * d * d;
      const disc = B * B - 4 * A * C;
      const sqrtD = Math.sqrt(Math.max(0, disc));
      const r1 = (-B - sqrtD) / (2 * A);
      const r2 = (-B + sqrtD) / (2 * A);
      const idMax = d / rsEff;

      idq = r1;
      vgsq = vgNode - idq * rsEff;
      rootsInfo = {
        A, B, C, r1, r2,
        vgs1: vgNode - r1 * rsEff,
        vgs2: vgNode - r2 * rsEff,
        boundLabel: `0 ≤ ID < ${fmt(idMax)} mA (เพื่อให้ VGS > VT)`,
      };
      crossCheckId = bisectRoot((id) => k * (vgNode - id * rsEff - vt) ** 2 - id, 0, idMax);

      steps.push(`3) แก้สมการกำลังสอง: ${fmt(A, 4)}·ID² + (${fmt(B, 4)})·ID + ${fmt(C, 4)} = 0`);
      steps.push(`   รากที่ 1: ID = ${fmt(r1)} mA → VGS = ${fmt(rootsInfo.vgs1)} V (> VT = ${fmt(vt)} V → Physical Root ✓)`);
      steps.push(`   รากที่ 2: ID = ${fmt(r2)} mA → VGS = ${fmt(rootsInfo.vgs2)} V (< VT = ${fmt(vt)} V → Non-physical ✗)`);
    }
  } else if (bias === 'feedback') {
    steps.push(`2) สมการไบอัส (Drain-to-Gate Feedback): IG ≈ 0 ผ่าน RG → VGS = VDS = VDD - ID·RD = ${fmt(vdd)} - ${fmt(rd)}·ID`);
    if (vdd <= vt) {
      isCutoff = true;
      idq = 0;
      vgsq = vdd;
      vgNode = vdd;
      steps.push(`3) ตรวจสอบ Cutoff: VDD (${fmt(vdd)} V) ≤ VT (${fmt(vt)} V) → Cutoff (ID = 0 mA)`);
    } else {
      const d = vdd - vt;
      const A = k * rd * rd;
      const B = -(2 * k * d * rd + 1);
      const C = k * d * d;
      const disc = B * B - 4 * A * C;
      const sqrtD = Math.sqrt(Math.max(0, disc));
      const r1 = (-B - sqrtD) / (2 * A);
      const r2 = (-B + sqrtD) / (2 * A);
      const idMax = d / rd;

      idq = r1;
      vgsq = vdd - idq * rd;
      vgNode = vgsq;
      rootsInfo = {
        A, B, C, r1, r2,
        vgs1: vdd - r1 * rd,
        vgs2: vdd - r2 * rd,
        boundLabel: `0 ≤ ID < ${fmt(idMax)} mA (เพื่อให้ VGS > VT)`,
      };
      crossCheckId = bisectRoot((id) => k * (vdd - id * rd - vt) ** 2 - id, 0, idMax);

      steps.push(`3) แก้สมการกำลังสอง: ${fmt(A, 4)}·ID² + (${fmt(B, 4)})·ID + ${fmt(C, 4)} = 0`);
      steps.push(`   รากที่ 1: ID = ${fmt(r1)} mA → VGS = VDS = ${fmt(rootsInfo.vgs1)} V (> VT = ${fmt(vt)} V → Physical Root ✓)`);
      steps.push(`   รากที่ 2: ID = ${fmt(r2)} mA → VGS = VDS = ${fmt(rootsInfo.vgs2)} V (< VT = ${fmt(vt)} V → Non-physical ✗)`);
    }
  }

  const vsNode = idq * rsEff;
  const vdNode = vdd - idq * rd;
  if (bias === 'feedback') vgNode = vdNode;
  vdsq = vdNode - vsNode;
  vdsSat = isCutoff ? 0 : Math.max(0, vgsq - vt);

  steps.push(`4) แรงดัน Node: VS = ${fmt(vsNode)} V, VD = ${fmt(vdNode)} V, VG = ${fmt(vgNode)} V, VDS = ${fmt(vdsq)} V`);

  if (isCutoff) {
    return {
      caseCode, device, bias, params: p,
      status: 'CUTOFF',
      statusLabel: 'CUTOFF (ID = 0 mA)',
      isModelValid: true,
      idq, vgsq, vdsq, vdsSat,
      vgNode, vsNode, vdNode, rsEff,
      rootsInfo, crossCheckId, steps,
      reason: `VGS (${fmt(vgsq)} V) ≤ VT (${fmt(vt)} V) แรงดัน Gate ไม่ถึง Threshold อุปกรณ์อยู่ในย่าน Cutoff`,
    };
  }

  steps.push(`5) ตรวจย่าน Saturation: VDS (${fmt(vdsq)} V) ${vdsq >= vdsSat ? '≥' : '<'} VDS(sat) = VGS - VT = ${fmt(vdsSat)} V`);

  if (vdsq < vdsSat) {
    return {
      caseCode, device, bias, params: p,
      status: 'MODEL_UNSATISFIABLE',
      statusLabel: 'OHMIC / MODEL UNSATISFIABLE',
      isModelValid: false,
      idq, vgsq, vdsq, vdsSat,
      vgNode, vsNode, vdNode, rsEff,
      rootsInfo, crossCheckId, steps,
      reason: `VDS (${fmt(vdsq)} V) < VDS(sat) (${fmt(vdsSat)} V) อุปกรณ์เข้าสู่ย่าน Ohmic/Triode สมการ Square-law Saturation ไม่รองรับ`,
    };
  }

  return {
    caseCode, device, bias, params: p,
    status: 'SATURATION',
    statusLabel: 'SATURATION (MODEL VALID)',
    isModelValid: true,
    idq, vgsq, vdsq, vdsSat,
    vgNode, vsNode, vdNode, rsEff,
    rootsInfo, crossCheckId, steps,
    reason: `จุดทำงานอยู่ในย่าน Saturation (VDS = ${fmt(vdsq)} V ≥ VDS(sat) = ${fmt(vdsSat)} V)`,
  };
}
