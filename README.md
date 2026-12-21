# FET Bias & Q-Point Analyzer — ENG29 2121 Lab 06

**Repository:** https://github.com/siripongsukluang412-creator/jfet-analyzer  
**Scope:** N-channel DC Bias & Q-point analysis for **JFET**, **d-MOSFET**, and **e-MOSFET** across **Fixed Bias**, **Self-Bias**, **Voltage-Divider Bias**, and **Drain-to-Gate Feedback** (`EE01`–`EE09`).

## Quick Start (Web UI)

Run with any static HTTP server (ES Modules require HTTP rather than `file://`):

```bash
python -m http.server 8000
# Windows Python Launcher: py -m http.server 8000
```

Then open `http://localhost:8000/` (or right-click `index.html` in VS Code → **Open with Live Server**).

---

## 1. EE01–EE09 Coverage & Preset Status

| Code | Device | Bias Topology | Key Model / Bias Relation | Preset Status |
|---|---|---|---|---|
| `EE01` | `JFET` | `Fixed Bias` | `VGS = VG`, `VP <= VGS <= 0` | `MODEL_VALID` (`SATURATION`) |
| `EE02` | `JFET` | `Self-Bias` | `VG = 0`, `VGS = -ID * RS` | `MODEL_VALID` (`SATURATION`) |
| `EE03` | `JFET` | `Voltage-Divider Bias` | `VG = VDD * R2 / (R1 + R2)`, `VGS = VG - ID * RS` | `MODEL_VALID` (`SATURATION`) |
| `EE04` | `d-MOSFET` | `Fixed Bias` | `VGS = VG` (supports `VGS > 0` enhancement mode) | `MODEL_VALID` (`SATURATION`) |
| `EE05` | `d-MOSFET` | `Self-Bias` | `VG = 0`, `VGS = -ID * RS` | `MODEL_VALID` (`SATURATION`) |
| `EE06` | `d-MOSFET` | `Voltage-Divider Bias` | `VG = VDD * R2 / (R1 + R2)`, `VGS = VG - ID * RS` | `MODEL_VALID` (`SATURATION`) |
| `EE07` | `e-MOSFET` | `Fixed Bias` | `VGS = VG`, `ID = K * (VGS - VT)^2` (`VGS > VT`) | `MODEL_VALID` (`SATURATION`) |
| `EE08` | `e-MOSFET` | `Voltage-Divider Bias` | `VG = VDD * R2 / (R1 + R2)`, `VGS = VG - ID * RS` | `MODEL_VALID` (`SATURATION`) |
| `EE09` | `e-MOSFET` | `Drain-to-Gate Feedback` | `IG ~ 0`, `VGS = VDS = VDD - ID * RD` | `MODEL_VALID` (`SATURATION`) |

---

## 2. Reference Input Parameters & Units

Unit contract: `1 mA * 1 kOhm = 1 V` (no silent unit conversions).

| Group | Parameters | Units | Valid Range / Notes |
|---|---|---|---|
| DC Supply & Gate | `VDD`, `VG` | `V` | `VDD > 0`; `VG` referenced to ground |
| Resistors | `RD`, `RS`, `RG`, `R1`, `R2` | `kOhm` | `RD > 0`, `RS >= 0`, `R1, R2 > 0`, `RG > 0` (`IG ~ 0`) |
| `JFET` / `d-MOSFET` | `IDSS`, `VP` (`VGS(off)`) | `mA`, `V` | `IDSS > 0`, `VP < 0` (N-channel Shockley model) |
| `e-MOSFET` | `VT`, `K` | `V`, `mA/V^2` | `VT > 0`, `K > 0` (Threshold square-law model) |

---

## 3. Calculated Q-Point & Node Voltages (3 FET Families)

| Case | Device & Bias | Inputs | `I_DQ` (`mA`) | `V_GSQ` (`V`) | `V_DSQ` (`V`) | `V_G` (`V`) | `V_S` (`V`) | `V_D` (`V`) | Operating Status |
|---|---|---|---|---|---|---|---|---|---|
| `EE02` | `JFET` `Self-Bias` | `VDD=15V, RD=2kOhm, RS=1kOhm, IDSS=8mA, VP=-4V` | `2.000` | `-2.000` | `9.000` | `0.000` | `2.000` | `11.000` | `SATURATION` (`MODEL_VALID`) |
| `EE03` | `JFET` `Voltage-Divider Bias` | `VDD=15V, RD=1kOhm, RS=1kOhm, R1=400kOhm, R2=100kOhm, IDSS=8mA, VP=-4V` | `4.127` | `-1.127` | `6.746` | `3.000` | `4.127` | `10.873` | `SATURATION` (`MODEL_VALID`) |
| `EE04` | `d-MOSFET` `Fixed Bias` | `VDD=15V, RD=0.5kOhm, VG=+1V, IDSS=8mA, VP=-4V` | `12.500` | `1.000` | `8.750` | `1.000` | `0.000` | `8.750` | `SATURATION` (`MODEL_VALID`) |
| `EE06` | `d-MOSFET` `Voltage-Divider Bias` | `VDD=15V, RD=0.5kOhm, RS=0.2kOhm, R1=400kOhm, R2=100kOhm, IDSS=8mA, VP=-4V` | `11.266` | `0.747` | `7.114` | `3.000` | `2.253` | `9.367` | `SATURATION` (`MODEL_VALID`) |
| `EE07` | `e-MOSFET` `Fixed Bias` | `VDD=15V, RD=2kOhm, VG=+4V, VT=2V, K=1mA/V^2` | `4.000` | `4.000` | `7.000` | `4.000` | `0.000` | `7.000` | `SATURATION` (`MODEL_VALID`) |
| `EE08` | `e-MOSFET` `Voltage-Divider Bias` | `VDD=15V, RD=2kOhm, RS=0.5kOhm, R1=200kOhm, R2=100kOhm, VT=2V, K=0.5mA/V^2` | `2.000` | `4.000` | `10.000` | `5.000` | `1.000` | `11.000` | `SATURATION` (`MODEL_VALID`) |
| `EE09` | `e-MOSFET` `Drain-to-Gate Feedback` | `VDD=12V, RD=2kOhm, VT=2V, K=1mA/V^2` | `4.000` | `4.000` | `4.000` | `4.000` | `0.000` | `4.000` | `SATURATION` (`MODEL_VALID`) |

---

## 4. Verification Evidence (`docs/evidence/`)

### (A) Transfer Characteristic × Bias Line + Q & (B) DC Drain Load Line + Q (`EE02`)
`EE02` (`JFET` `Self-Bias`): intersection at `Q (-2.00 V, 2.00 mA)` and `DC Drain Load Line` at `Q (9.00 V, 2.00 mA)` with `VDS >= VDS(sat) = 2.00 V`.

![EE02 Transfer Curve, Bias Line, and DC Drain Load Line](docs/evidence/ee02_qpoint_graphs.png)

### (C) Parameter Sensitivity (`EE08`: `RS` changed from `0.5 kOhm` to `1.5 kOhm`)
Increasing `RS` from `0.5 kOhm` to `1.5 kOhm` steepens the `Bias Line` slope, shifting `Q` from `(4.000 V, 2.000 mA, VDSQ=10.000 V)` to `(3.442 V, 1.039 mA, VDSQ=11.364 V)`.

![EE08 Parameter Sensitivity](docs/evidence/ee08_sensitivity.png)

### (D) `CUTOFF` & Region Warning Cases (`EE02` low `VDD`, `EE07` `VG < VT`)
- **`EE02` with `VDD = 6 V` (`REGION_INVALID` / `MODEL_UNSATISFIABLE`)**: `VDS = 0.000 V < VDS(sat) = 2.000 V` (Ohmic region).
- **`EE07` with `VG = 1.5 V < VT = 2 V` (`CUTOFF`)**: `IDQ = 0.000 mA`, `VGSQ = 1.500 V`, `VDSQ = 15.000 V`.

![EE02 Ohmic Region Warning](docs/evidence/ee02_ohmic_warning.png)
![EE07 Cutoff Case](docs/evidence/ee07_cutoff_warning.png)

---

## 5. Fail-Closed Engineering Contract (`ER-01`–`ER-04`)

- **`ER-01` (Live Input Binding):** Every change to `VDD`, `RD`, `RS`, `VG`, `R1`, `R2`, `IDSS`, `VP`, `VT`, or `K` immediately recomputes `Q-point`, node voltages, and both plots; no stale values are reused.
- **`ER-02` (Fail-Closed Model Validation):** Non-physical quadratic roots (`VGS < VP` for Shockley or `VGS < VT` for square-law) are rejected (`NO_PHYSICAL_ROOT` guard). Invalid inputs return `INPUT_INVALID`. Cases violating saturation (`VDS < VGS - VP` or `VDS < VGS - VT`, or `JFET` with `VGS > 0`) are flagged `REGION_INVALID` / `MODEL_UNSATISFIABLE` and are never reported as `MODEL_VALID`.
- **`ER-03` (Consistent Units & Node Reference):** All outputs report explicit units (`mA`, `V`, `kOhm`, `mA/V^2`) and consistent ground-referenced `V_G`, `V_S`, `V_D` from the same input set.
- **`ER-04` (Graph Consistency):** `Transfer Characteristic × Bias Line` and `DC Drain Load Line` plot the exact same computed `Q-point` and `VDS(sat)` boundary, never mixing `VGS` and `VDS` on the same axis.

---

## 6. Lab 06 Review Questions (`Q1`–`Q5`)

1. **What does the intersection of the `Transfer Characteristic` and `Bias Line` represent?**  
   It yields the simultaneous DC solution `(VGSQ, IDQ)` that satisfies both the device physics (`ID` vs `VGS`) and the external gate-source biasing network (e.g., `EE02`: `VGSQ = -2.000 V`, `IDQ = 2.000 mA`).
2. **Why does `e-MOSFET` require considering `VT` and different gate bias circuits than `JFET`?**  
   An N-channel `e-MOSFET` has no conducting channel at `VGS = 0 V` and remains in `CUTOFF` until `VGS > VT` (e.g., `EE07` at `VG = 1.5 V < VT = 2 V` gives `IDQ = 0 mA`), so `Self-Bias` (`VG = 0 V`) cannot turn it on.
3. **How does changing `RS` affect the `Bias Line` and `Q-point`?**  
   Increasing `RS` increases negative source feedback (`VGS = VG - ID * RS`), making the `Bias Line` steeper in `(VGS, ID)` and lowering `IDQ` while shifting `VGSQ` more negative (e.g., in `EE08`, increasing `RS` from `0.5` to `1.5 kOhm` drops `IDQ` from `2.000 mA` to `1.039 mA`).
4. **How do `Drain-to-Gate Feedback` and `Self-Bias` differ in setting `VGS`?**  
   `Self-Bias` (`EE02`/`EE05`) uses `RS` with `VG = 0 V` so `VGS = -ID * RS` (negative), whereas `Drain-to-Gate Feedback` (`EE09`) ties Gate to Drain via `RG` (`IG ~ 0`) with grounded Source so `VGS = VDS = VDD - ID * RD` (positive, keeping `VGS > VT`).
5. **Why can a `Q-point` from a single transfer/bias equation fail to be valid in practice?**  
   Solving the transfer/bias intersection alone assumes saturation; if `VDD` is too low or `RD` is too high, `VDS` drops below `VDS(sat)` into the Ohmic region (e.g., `EE02` at `VDD = 6 V` gives `VDS = 0.000 V < VDS(sat) = 2.000 V`), invalidating the saturation model.

---

## Lab 05 CLI Reference

The original Lab 05 Python CLI (`src/jfet_model.py` and `src/self_bias.py`, `N-channel JFET` `Self-Bias` only) remains available in `src/` with `matplotlib` as the only dependency:

```powershell
py src/jfet_model.py --idss 8 --vp -4
py src/self_bias.py --idss 8 --vp -4 --vdd 15 --rd 2 --rs 1 --cross-check
```

| Flag | Unit | Valid Range | Default | Module |
|---|---|---|---|---|
| `--idss` | `mA` | `> 0` | `8.0` | `jfet_model`, `self_bias` |
| `--vp` | `V` | `< 0` | `-4.0` | `jfet_model`, `self_bias` |
| `--vdd` | `V` | `> 0` | `15.0` | `self_bias` |
| `--rd` | `kOhm` | `> 0` | `2.0` | `self_bias` |
| `--rs` | `kOhm` | `>= 0` | `1.0` | `self_bias` |
| `--points` | count | `11..2001` | `201` | `jfet_model` |
| `--out` | path | — | `outputs/transfer_curve.png` | `jfet_model` |
| `--show` | bool | flag | off | `jfet_model` |
| `--cross-check` | bool | flag | off | `self_bias` |

**Exit codes (`self_bias.py`):** `0` (`SATURATION`), `2` (`INPUT_INVALID`), `3` (`MODEL_UNSATISFIABLE`).  
Lab 05 validation records and plots remain in [`docs/validation.md`](docs/validation.md) and [`outputs/transfer_curve.png`](outputs/transfer_curve.png).
