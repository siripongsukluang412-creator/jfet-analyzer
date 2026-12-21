import { DEVICES, BIASES, PRESETS, solveFetBias } from './fet-solver.js';
import { renderSchematicSvg } from './schematic.js';
import { renderTransferChart, renderLoadLineChart } from './charts.js';

const PARAM_META = {
  vdd: { label: 'VDD (Supply)', unit: 'V', min: 1, max: 30, step: 0.5 },
  rd: { label: 'RD (Drain)', unit: 'kΩ', min: 0.1, max: 10, step: 0.1 },
  rs: { label: 'RS (Source)', unit: 'kΩ', min: 0, max: 5, step: 0.1 },
  rg: { label: 'RG (Gate, IG≈0)', unit: 'kΩ', min: 10, max: 2000, step: 10 },
  vg: { label: 'VG (Gate Bias)', unit: 'V', min: -8, max: 12, step: 0.1 },
  r1: { label: 'R1 (Upper Div.)', unit: 'kΩ', min: 10, max: 1000, step: 10 },
  r2: { label: 'R2 (Lower Div.)', unit: 'kΩ', min: 10, max: 1000, step: 10 },
  idss: { label: 'IDSS', unit: 'mA', min: 1, max: 25, step: 0.5 },
  vp: { label: 'VP = VGS(off)', unit: 'V', min: -10, max: -0.5, step: 0.1 },
  vt: { label: 'VT (Threshold)', unit: 'V', min: 0.5, max: 6, step: 0.1 },
  k: { label: 'K (Square-law)', unit: 'mA/V²', min: 0.1, max: 5, step: 0.1 },
};

const state = {
  device: 'jfet',
  bias: 'self',
  activePreset: 'EE02',
  params: { ...PRESETS[1].params },
};

const els = {
  presetGrid: document.getElementById('presetGrid'),
  deviceSelect: document.getElementById('deviceSelect'),
  biasSelect: document.getElementById('biasSelect'),
  modelFormula: document.getElementById('modelFormula'),
  paramsContainer: document.getElementById('paramsContainer'),
  schematicContainer: document.getElementById('schematicContainer'),
  statusBanner: document.getElementById('statusBanner'),
  metricsGrid: document.getElementById('metricsGrid'),
  crossCheckBadge: document.getElementById('crossCheckBadge'),
  transferChart: document.getElementById('transferChart'),
  loadLineChart: document.getElementById('loadLineChart'),
  stepsList: document.getElementById('stepsList'),
  rootsBox: document.getElementById('rootsBox'),
  caseBadge: document.getElementById('caseBadge'),
  runVerifyBtn: document.getElementById('runVerifyBtn'),
  verifySection: document.getElementById('verifySection'),
  verifyTableWrap: document.getElementById('verifyTableWrap'),
  closeVerifyBtn: document.getElementById('closeVerifyBtn'),
};

function fmt(v, d = 3) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  return (Math.abs(v) < 1e-12 ? 0 : v).toFixed(d);
}

function getActiveParamKeys(device, bias) {
  const keys = ['vdd', 'rd'];
  if (bias === 'fixed') keys.push('vg');
  if (bias === 'self') keys.push('rs', 'rg');
  if (bias === 'divider') keys.push('rs', 'r1', 'r2');
  if (bias === 'feedback') keys.push('rg');
  if (device === 'jfet' || device === 'dmosfet') keys.push('idss', 'vp');
  else keys.push('vt', 'k');
  return keys;
}

function initSelectors() {
  els.deviceSelect.innerHTML = Object.values(DEVICES)
    .map((d) => `<option value="${d.id}">${d.name}</option>`)
    .join('');

  PRESETS.forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    btn.dataset.code = p.code;
    btn.textContent = p.code;
    btn.title = `${p.label}\n${p.note}`;
    btn.addEventListener('click', () => loadPreset(p.code));
    els.presetGrid.appendChild(btn);
  });
}

function syncBiasOptions() {
  const supported = DEVICES[state.device].supportedBiases;
  if (!supported.includes(state.bias)) {
    state.bias = supported[0];
  }
  els.biasSelect.innerHTML = supported
    .map((b) => `<option value="${b}">${BIASES[b].name}</option>`)
    .join('');
  els.biasSelect.value = state.bias;
  els.modelFormula.innerHTML = DEVICES[state.device].equationHtml;
}

function renderParamControls() {
  const keys = getActiveParamKeys(state.device, state.bias);
  els.paramsContainer.innerHTML = '';

  keys.forEach((key) => {
    const meta = PARAM_META[key];
    const row = document.createElement('div');
    row.className = 'param-row';

    const val = state.params[key];
    row.innerHTML = `
      <div class="param-top">
        <span class="param-label">${meta.label}</span>
        <div class="param-input-wrap">
          <input type="number" id="num_${key}" value="${val}" step="${meta.step}">
          <span class="param-unit">${meta.unit}</span>
        </div>
      </div>
      <input type="range" id="rng_${key}" min="${meta.min}" max="${meta.max}" step="${meta.step}" value="${Math.min(meta.max, Math.max(meta.min, val))}">
    `;

    const numInput = row.querySelector(`#num_${key}`);
    const rngInput = row.querySelector(`#rng_${key}`);

    numInput.addEventListener('input', () => {
      const parsed = parseFloat(numInput.value);
      state.params[key] = Number.isFinite(parsed) ? parsed : NaN;
      if (Number.isFinite(parsed)) {
        rngInput.value = Math.min(meta.max, Math.max(meta.min, parsed));
      }
      state.activePreset = null;
      update();
    });

    rngInput.addEventListener('input', () => {
      const parsed = parseFloat(rngInput.value);
      state.params[key] = parsed;
      numInput.value = parsed;
      state.activePreset = null;
      update();
    });

    els.paramsContainer.appendChild(row);
  });
}

function loadPreset(code) {
  const preset = PRESETS.find((p) => p.code === code);
  if (!preset) return;
  state.device = preset.device;
  state.bias = preset.bias;
  state.params = { ...preset.params };
  state.activePreset = code;

  els.deviceSelect.value = state.device;
  syncBiasOptions();
  renderParamControls();
  update();
}

function loadEdgePreset(edgeKey) {
  if (edgeKey === 'cutoff') {
    state.device = 'emosfet';
    state.bias = 'fixed';
    state.params = { ...PRESETS[6].params, vg: 1.5 };
    state.activePreset = 'edge:cutoff';
  } else if (edgeKey === 'ohmic') {
    state.device = 'jfet';
    state.bias = 'self';
    state.params = { ...PRESETS[1].params, vdd: 6 };
    state.activePreset = 'edge:ohmic';
  } else if (edgeKey === 'fwdgate') {
    state.device = 'jfet';
    state.bias = 'fixed';
    state.params = { ...PRESETS[0].params, vg: 1.0 };
    state.activePreset = 'edge:fwdgate';
  }
  els.deviceSelect.value = state.device;
  syncBiasOptions();
  renderParamControls();
  update();
}

function update() {
  // Highlight active preset
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.code === state.activePreset);
  });
  document.querySelectorAll('.edge-btn').forEach((btn) => {
    btn.classList.toggle('active', `edge:${btn.dataset.edge}` === state.activePreset);
  });

  const result = solveFetBias(state.device, state.bias, state.params);
  els.caseBadge.textContent = `${result.caseCode} · ${DEVICES[state.device].shortName}`;

  // Status Banner
  let bannerClass = 'status-banner';
  if (result.status === 'MODEL_UNSATISFIABLE') bannerClass += ' warn';
  else if (result.status === 'INVALID_INPUT') bannerClass += ' error';
  else if (result.status === 'CUTOFF') bannerClass += ' cutoff';
  els.statusBanner.className = bannerClass;
  els.statusBanner.innerHTML = `
    <div class="status-title">${result.statusLabel} · ${DEVICES[state.device].name} / ${BIASES[state.bias].name}</div>
    <div>${result.reason}</div>
  `;

  // Metrics
  if (result.status === 'INVALID_INPUT') {
    els.metricsGrid.innerHTML = `<div class="metric-card"><div class="metric-name">สถานะ</div><div class="metric-val">Invalid Input</div></div>`;
    els.crossCheckBadge.textContent = '';
  } else {
    const qMark = result.isModelValid ? '' : ' (ไม่รับรอง)';
    els.metricsGrid.innerHTML = `
      <div class="metric-card primary"><div class="metric-name">I<sub>DQ</sub>${qMark}</div><div class="metric-val">${fmt(result.idq)} mA</div></div>
      <div class="metric-card primary"><div class="metric-name">V<sub>GSQ</sub>${qMark}</div><div class="metric-val">${fmt(result.vgsq)} V</div></div>
      <div class="metric-card primary"><div class="metric-name">V<sub>DSQ</sub>${qMark}</div><div class="metric-val">${fmt(result.vdsq)} V</div></div>
      <div class="metric-card"><div class="metric-name">V<sub>DS(sat)</sub></div><div class="metric-val">${fmt(result.vdsSat)} V</div></div>
      <div class="metric-card"><div class="metric-name">V<sub>G</sub> (Gate)</div><div class="metric-val">${fmt(result.vgNode)} V</div></div>
      <div class="metric-card"><div class="metric-name">V<sub>S</sub> (Source)</div><div class="metric-val">${fmt(result.vsNode)} V</div></div>
      <div class="metric-card"><div class="metric-name">V<sub>D</sub> (Drain)</div><div class="metric-val">${fmt(result.vdNode)} V</div></div>
    `;

    if (result.crossCheckId !== null && Number.isFinite(result.crossCheckId)) {
      const diff = Math.abs(result.idq - result.crossCheckId);
      els.crossCheckBadge.textContent = `Analytic vs Bisection |ΔID| = ${diff.toExponential(2)} mA`;
    } else {
      els.crossCheckBadge.textContent = 'Direct Closed-Form Evaluation';
    }
  }

  // Schematic & Charts
  els.schematicContainer.innerHTML = renderSchematicSvg(result);
  els.transferChart.innerHTML = renderTransferChart(result);
  els.loadLineChart.innerHTML = renderLoadLineChart(result);

  // Walkthrough steps
  els.stepsList.innerHTML = result.steps.map((s) => `<li>${s}</li>`).join('');

  if (result.rootsInfo) {
    const r = result.rootsInfo;
    els.rootsBox.hidden = false;
    els.rootsBox.innerHTML = `
      <strong>การคัดเลือกรากทางฟิสิกส์ (Physical Root Selection):</strong>
      ช่วงที่ถูกต้อง: <code>${r.boundLabel}</code> &nbsp;|&nbsp;
      รากที่ 1 = <b>${fmt(r.r1)} mA</b> (V<sub>GS</sub> = ${fmt(r.vgs1)} V) ✓ &nbsp;|&nbsp;
      รากที่ 2 = <b>${fmt(r.r2)} mA</b> (V<sub>GS</sub> = ${fmt(r.vgs2)} V) ✗
    `;
  } else {
    els.rootsBox.hidden = true;
  }
}

function formatKeyInputs(device, bias, p) {
  const parts = [`VDD=${p.vdd}V`, `RD=${p.rd}kΩ`];
  if (bias === 'fixed') parts.push(`VG=${p.vg}V`);
  if (bias === 'self' || bias === 'divider') parts.push(`RS=${p.rs}kΩ`);
  if (bias === 'divider') parts.push(`R1=${p.r1}kΩ`, `R2=${p.r2}kΩ`);
  if (device === 'emosfet') parts.push(`VT=${p.vt}V`, `K=${p.k}mA/V²`);
  else parts.push(`IDSS=${p.idss}mA`, `VP=${p.vp}V`);
  return parts.join(', ');
}

function runVerificationSuite() {
  const checks = [
    ...PRESETS.map((p) => {
      const res = solveFetBias(p.device, p.bias, p.params);
      const pass = res.status === 'SATURATION' && res.isModelValid;
      return {
        name: `${p.code} (${DEVICES[p.device].shortName} ${BIASES[p.bias].name})`,
        inputs: formatKeyInputs(p.device, p.bias, p.params),
        expected: 'SATURATION',
        observed: `${res.status} | IDQ=${fmt(res.idq)} mA, VGSQ=${fmt(res.vgsq)} V, VDSQ=${fmt(res.vdsq)} V (VG=${fmt(res.vgNode)}V, VS=${fmt(res.vsNode)}V, VD=${fmt(res.vdNode)}V)`,
        pass,
      };
    }),
    (() => {
      const p = { ...PRESETS[6].params, vg: 1.5 }; // EE07 with VG < VT
      const res = solveFetBias('emosfet', 'fixed', p);
      return {
        name: 'EE07-Cutoff (VG < VT)',
        inputs: formatKeyInputs('emosfet', 'fixed', p),
        expected: 'CUTOFF (ID=0)',
        observed: `${res.status} | IDQ=${fmt(res.idq)} mA, VGSQ=${fmt(res.vgsq)} V, VDSQ=${fmt(res.vdsq)} V`,
        pass: res.status === 'CUTOFF' && res.idq === 0,
      };
    })(),
    (() => {
      const p = { ...PRESETS[1].params, vdd: 6 }; // EE02 with low VDD -> Ohmic
      const res = solveFetBias('jfet', 'self', p);
      return {
        name: 'EE02-Ohmic (VDD=6 V)',
        inputs: formatKeyInputs('jfet', 'self', p),
        expected: 'MODEL_UNSATISFIABLE',
        observed: `${res.status} | VDS=${fmt(res.vdsq)} V < VDS(sat)=${fmt(res.vdsSat)} V`,
        pass: res.status === 'MODEL_UNSATISFIABLE' && !res.isModelValid,
      };
    })(),
    (() => {
      const p = { ...PRESETS[0].params, vg: 1.0 }; // EE01 JFET with VGS > 0
      const res = solveFetBias('jfet', 'fixed', p);
      return {
        name: 'EE01-ForwardGate (VGS > 0)',
        inputs: formatKeyInputs('jfet', 'fixed', p),
        expected: 'MODEL_UNSATISFIABLE',
        observed: `${res.status} | VGS=${fmt(res.vgsq)} V > 0 V`,
        pass: res.status === 'MODEL_UNSATISFIABLE' && !res.isModelValid,
      };
    })(),
    (() => {
      const p = { ...PRESETS[1].params, vp: 4 }; // Invalid VP > 0
      const res = solveFetBias('jfet', 'self', p);
      return {
        name: 'Invalid Input (VP = +4 V)',
        inputs: 'VP=+4V',
        expected: 'INVALID_INPUT',
        observed: `${res.status}`,
        pass: res.status === 'INVALID_INPUT',
      };
    })(),
  ];

  const rows = checks.map((c) => `
    <tr>
      <td><strong>${c.name}</strong></td>
      <td><small>${c.inputs}</small></td>
      <td>${c.expected}</td>
      <td><code>${c.observed}</code></td>
      <td><span class="${c.pass ? 'pill-pass' : 'pill-fail'}">${c.pass ? 'PASS' : 'FAIL'}</span></td>
    </tr>
  `).join('');

  els.verifyTableWrap.innerHTML = `
    <table>
      <thead><tr><th>Case</th><th>Input Parameters</th><th>Expected</th><th>Observed (Q-Point &amp; Nodes)</th><th>Result</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
  els.verifySection.hidden = false;
  els.verifySection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

els.deviceSelect.addEventListener('change', () => {
  state.device = els.deviceSelect.value;
  state.activePreset = null;
  syncBiasOptions();
  renderParamControls();
  update();
});

els.biasSelect.addEventListener('change', () => {
  state.bias = els.biasSelect.value;
  state.activePreset = null;
  renderParamControls();
  update();
});

els.runVerifyBtn.addEventListener('click', runVerificationSuite);
els.closeVerifyBtn.addEventListener('click', () => {
  els.verifySection.hidden = true;
});

document.querySelectorAll('.edge-btn').forEach((btn) => {
  btn.addEventListener('click', () => loadEdgePreset(btn.dataset.edge));
});

initSelectors();
loadPreset('EE02');
