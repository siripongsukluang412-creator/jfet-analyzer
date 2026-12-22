# FET Bias & Q-Point Analyzer — ENG29 2121 Lab 06 (Web UI) + Lab 05 (CLI)

**Repository:** https://github.com/siripongsukluang412-creator/jfet-analyzer  
**Scope:** Built on top of Lab 05 (`jfet-analyzer`), extending the N-channel DC Bias & Q-point analyzer to **JFET**, **d-MOSFET**, and **e-MOSFET** across **Fixed Bias**, **Self-Bias**, **Voltage-Divider Bias**, and **Drain-to-Gate Feedback** (`EE01`–`EE09`).

---

## วิธีรัน Lab 06 Web UI (Quick Start)

เว็บแอปเป็น static client-side ล้วน (ไม่มี build step และไม่มี dependency เพิ่ม) แต่โหลดสคริปต์เป็น ES module (`<script type="module">`) จึงต้องเปิดผ่าน local web server ไม่ใช่ `file://`

1. เปิด terminal ที่โฟลเดอร์ `jfet-analyzer/` (โฟลเดอร์เดียวกับ `index.html`)
2. รัน local server:

```powershell
py -m http.server 8000
```

3. เปิดเบราว์เซอร์ไปที่ <http://localhost:8000/>
4. เลือกกรณีตัวอย่าง `EE01`–`EE09` หรือปรับพารามิเตอร์ในหน้าเว็บ — Q-point, แรงดันโหนด, กราฟ และขั้นตอนคำนวณจะอัปเดตทันที
5. กดปุ่ม **ตรวจสมการ EE01–EE09** เพื่อตรวจสอบทั้ง 9 กรณีเทียบกับตารางในหัวข้อ 3

> ทางเลือก: ถ้าใช้ VS Code ให้คลิกขวาที่ `index.html` → **Open with Live Server** แทนการรัน `http.server`
>
> การรัน Lab 05 CLI (`src/jfet_model.py`, `src/self_bias.py`) ดูหัวข้อ **วิธีใช้งาน** ด้านล่าง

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
| `EE01` | `JFET` `Fixed Bias` | `VDD=15V, RD=2kOhm, RS=0kOhm, VG=-1.5V, IDSS=8mA, VP=-4V` | `3.125` | `-1.500` | `8.750` | `-1.500` | `0.000` | `8.750` | `SATURATION` (`MODEL_VALID`) |
| `EE02` | `JFET` `Self-Bias` | `VDD=15V, RD=2kOhm, RS=1kOhm, IDSS=8mA, VP=-4V` | `2.000` | `-2.000` | `9.000` | `0.000` | `2.000` | `11.000` | `SATURATION` (`MODEL_VALID`) |
| `EE03` | `JFET` `Voltage-Divider Bias` | `VDD=15V, RD=1kOhm, RS=1kOhm, R1=400kOhm, R2=100kOhm, IDSS=8mA, VP=-4V` | `4.127` | `-1.127` | `6.746` | `3.000` | `4.127` | `10.873` | `SATURATION` (`MODEL_VALID`) |
| `EE04` | `d-MOSFET` `Fixed Bias` | `VDD=15V, RD=0.5kOhm, VG=+1V, IDSS=8mA, VP=-4V` | `12.500` | `1.000` | `8.750` | `1.000` | `0.000` | `8.750` | `SATURATION` (`MODEL_VALID`) |
| `EE05` | `d-MOSFET` `Self-Bias` | `VDD=15V, RD=0.5kOhm, RS=0.2kOhm, VG=0V, IDSS=8mA, VP=-4V` | `4.689` | `-0.938` | `11.718` | `0.000` | `0.938` | `12.656` | `SATURATION` (`MODEL_VALID`) |
| `EE06` | `d-MOSFET` `Voltage-Divider Bias` | `VDD=15V, RD=0.5kOhm, RS=0.2kOhm, R1=400kOhm, R2=100kOhm, IDSS=8mA, VP=-4V` | `11.266` | `0.747` | `7.114` | `3.000` | `2.253` | `9.367` | `SATURATION` (`MODEL_VALID`) |
| `EE07` | `e-MOSFET` `Fixed Bias` | `VDD=15V, RD=2kOhm, VG=+4V, VT=2V, K=1mA/V^2` | `4.000` | `4.000` | `7.000` | `4.000` | `0.000` | `7.000` | `SATURATION` (`MODEL_VALID`) |
| `EE08` | `e-MOSFET` `Voltage-Divider Bias` | `VDD=15V, RD=2kOhm, RS=0.5kOhm, R1=200kOhm, R2=100kOhm, VT=2V, K=0.5mA/V^2` | `2.000` | `4.000` | `10.000` | `5.000` | `1.000` | `11.000` | `SATURATION` (`MODEL_VALID`) |
| `EE09` | `e-MOSFET` `Drain-to-Gate Feedback` | `VDD=12V, RD=2kOhm, VT=2V, K=1mA/V^2` | `4.000` | `4.000` | `4.000` | `4.000` | `0.000` | `4.000` | `SATURATION` (`MODEL_VALID`) |

---

## 4. Fail-Closed Engineering Contract (`ER-01`–`ER-04`)

- **`ER-01` (Live Input Binding):** Every change to `VDD`, `RD`, `RS`, `VG`, `R1`, `R2`, `IDSS`, `VP`, `VT`, or `K` immediately recomputes `Q-point`, node voltages, and both plots; no stale values are reused.
- **`ER-02` (Fail-Closed Model Validation):** Non-physical quadratic roots (`VGS < VP` for Shockley or `VGS < VT` for square-law) are rejected (`NO_PHYSICAL_ROOT` guard). Invalid inputs return `INPUT_INVALID`. Cases violating saturation (`VDS < VGS - VP` or `VDS < VGS - VT`, or `JFET` with `VGS > 0`) are flagged `REGION_INVALID` / `MODEL_UNSATISFIABLE` and are never reported as `MODEL_VALID`.
- **`ER-03` (Consistent Units & Node Reference):** All outputs report explicit units (`mA`, `V`, `kOhm`, `mA/V^2`) and consistent ground-referenced `V_G`, `V_S`, `V_D` from the same input set.
- **`ER-04` (Graph Consistency):** `Transfer Characteristic × Bias Line` and `DC Drain Load Line` plot the exact same computed `Q-point` and `VDS(sat)` boundary, never mixing `VGS` and `VDS` on the same axis.

---

## 5. Lab 06 Review Questions (`Q1`–`Q5`)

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

## Lab 05 CLI Reference (Original Project Base)
# N-channel JFET DC Analyzer (CLI)

เครื่องมือบรรทัดคำสั่ง (Python + matplotlib) สำหรับวิเคราะห์ **DC transfer characteristic**
ของ N-channel JFET และหา **Q-point ของวงจร self-bias** พร้อมตรวจสอบว่า Q-point อยู่ในย่าน
Saturation จริงหรือไม่

Lab 05 · ENG29 2121 Computer Programming for Electrical Engineers · Individual Project
สโคป: N-channel JFET, DC, ย่าน Saturation เท่านั้น (ไม่มี AC analysis, P-channel, MOSFET, GUI)

**ทำไมต้องใช้เครื่องมือนี้** — การแก้ Q-point ด้วยมือต้องแก้ quadratic ที่มีสองราก
รากหนึ่งให้ `VGS < VP` ซึ่งเป็นไปไม่ได้ทางฟิสิกส์ และแม้ได้รากที่ถูกต้องแล้ว
ถ้า `VDS < VGS - VP` วงจรอยู่โซน ohmic ที่สมการ Shockley ใช้ไม่ได้ทั้งสมการ
เครื่องมือนี้ **คัดรากที่ไม่เชิงฟิสิกส์ออก** และ **ไม่รายงาน Q-point** เมื่อโมเดลใช้ไม่ได้
(fail-closed) แต่จะแสดงตัวเลข `VDS` เทียบ `VDS_sat` ให้ตรวจสอบแทน

---

## หลักฐานการตรวจสอบ (Lab 05 Step 7)

### Transfer characteristic

![Transfer Characteristic](outputs/transfer_curve.png)

### ตารางตรวจสอบ J1–J6

| Case | Input | Expected | Observed | PASS/FAIL |
|---|---|---|---|---|
| **J1** | `IDSS=8 mA, VP=-4 V, VGS=0 V` | `ID = 8.000 mA` (= IDSS) | `ID = 8.000 mA` | **PASS** |
| **J2** | `IDSS=8 mA, VP=-4 V, VGS=VP=-4 V` | `ID = 0.000 mA` (cutoff) | `ID = 0.000 mA` | **PASS** |
| **J3** | `IDSS=8 mA, VP=-4 V, VGS=-2 V` | `ID = 8(1-0.5)² = 2.000 mA` | `ID = 2.000 mA` | **PASS** |
| **J4** | `VDD=15 V, RD=2 kΩ, RS=1 kΩ, IDSS=8 mA, VP=-4 V` | `IDQ=2.000 mA, VGSQ=-2.000 V, VDSQ=9.000 V` (SATURATION) | Q-point ตรงทุกค่า, `VDS=9.000 >= VDS_sat=2.000` | **PASS** |
| **J5** | `VDD=6 V` (อื่นเดิม) | ไม่มี Q-point, `MODEL_UNSATISFIABLE`, exit 3 | `MODEL_UNSATISFIABLE`, `VDS=0.000 < VDS_sat=2.000`, exit 3 | **PASS** |
| **J6** | `--vp 4` และ `--vdd 0` | `INVALID_INPUT`, exit 2 | `INVALID_INPUT: VP must be ...` / `INVALID_INPUT: VDD must be > 0`, exit 2 | **PASS** |

### ตัวอย่างการคำนวณมือ (manual reference)

#### J3 — Transfer ที่ `VGS = -2 V`

```text
ID = IDSS(1 - VGS/VP)^2
   = 8(1 - (-2)/(-4))^2
   = 8(1 - 0.5)^2
   = 8(0.25)
   = 2.000 mA
```

อยู่ในโดเมน `VP (-4 V) <= VGS (-2 V) <= 0 V` (saturation)

#### J4 — Self-bias Q-point (`VDD=15 V`, `RD=2 kΩ`, `RS=1 kΩ`)

```text
a = RS/|VP| = 1/4 = 0.25
0.5 ID^2 - 5 ID + 8 = 0
  ×2 → ID^2 - 10 ID + 16 = 0 → (ID - 2)(ID - 8) = 0
  รากที่ 1: ID = 2 mA → VGS = -2 V → VP(-4) <= -2 <= 0 ✓ PHYSICAL
  รากที่ 2: ID = 8 mA → VGS = -8 V < VP(-4) ✗ REJECT
IDQ     = 2.000 mA
VGSQ    = -2.000 V
VDSQ    = 15 - 2(2 + 1) = 9.000 V
VDS_sat = VGSQ - VP = 2.000 V
  ตรวจ saturation: VDSQ (9.000 V) >= VDS_sat (2.000 V) → PASS
```

### Cross-check: analytic vs bisection

| Case | Analytic `IDQ` (mA) | Bisection `IDQ` (mA) | \|diff\| (mA) | Result |
|---|---|---|---|---|
| J4 | 2.000000000 | 2.000000000 | 0.000e+00 | PASS |
| V6 | 0.910234000 | 0.910234316 | 1.856e-13 | PASS |

รายละเอียดทั้งหมด (ผลรันจริงทุกเคส + หลักฐาน) อยู่ใน
[`docs/validation.md`](docs/validation.md)

---

## ความต้องการของระบบ

| รายการ | ค่า |
|---|---|
| Python | 3.10 ขึ้นไป (ทดสอบกับ 3.13.0) |
| Dependency | `matplotlib` เท่านั้น (ไม่มี pandas/scipy/Flask/ngspice) |
| OS | Windows / macOS / Linux (รันแบบ headless ได้) |

```powershell
py -m pip install matplotlib
```

> บนเครื่องที่ `python` ยังชี้ไปที่ Microsoft Store alias ให้ใช้ `py` แทน

---

## วิธีใช้งาน

### 1) พล็อต Transfer Characteristic

```powershell
py src/jfet_model.py --idss 8 --vp -4
```

```
N-channel JFET transfer model (Shockley, saturation region)
  IDSS = 8.000 mA    VP = -4.000 V
  domain -4.000 V <= VGS <= 0.000 V, samples = 201
  endpoint IDSS  : VGS = 0.000 V -> ID = 8.000 mA
  check point    : VGS = -2.000 V -> ID = 2.000 mA
  endpoint cutoff: VGS = -4.000 V -> ID = 0.000 mA
  plot saved     : outputs/transfer_curve.png
```

กราฟที่ได้: แกน `VGS (V)` / `ID (mA)`, marker จุด `IDSS` และจุด cutoff (`VGS = VP`),
สมการและเงื่อนไข `VP <= VGS <= 0` กำกับบนกราฟ
ใช้ `--show` ถ้าต้องการเปิดหน้าต่างกราฟแบบ interactive

### 2) หา Self-Bias Q-point (VDD = 15 V → Saturation)

```powershell
py src/self_bias.py --idss 8 --vp -4 --vdd 15 --rd 2 --rs 1 --cross-check
```

```
N-channel JFET self-bias Q-point (DC, saturation model)
  parameters : IDSS = 8.000 mA, VP = -4.000 V, VDD = 15.000 V, RD = 2.000 kOhm, RS = 1.000 kOhm
  self-bias a = RS/|VP| = 0.25000
  quadratic  : 0.500000*ID^2 -5.000000*ID +8.000000 = 0  (ID in mA)
  root #1    : ID = 2.000000 mA (VGS = -2.000 V) -> PHYSICAL
  root #2    : ID = 8.000000 mA (VGS = -8.000 V) -> rejected: VGS < VP
  candidate   : IDQ = 2.000 mA, VGSQ = -2.000 V, VDSQ = 9.000 V
  Q-point     : IDQ = 2.000 mA, VGSQ = -2.000 V, VDSQ = 9.000 V
  saturation  : VDS = 9.000 V >= VDS_sat = 2.000 V -> PASS
  cross-check : bisection IDQ = 2.000000000 mA (1 iterations), |analytic - bisection| = 0.000e+00 mA (atol 1e-06) -> PASS
  status      : SATURATION
  message     : valid Q-point: VDS = 9.000 V >= VDS_sat = 2.000 V
```

### 3) เคสที่โมเดลใช้ไม่ได้ (VDD = 6 V) — fail-closed

```powershell
py src/self_bias.py --idss 8 --vp -4 --vdd 6 --rd 2 --rs 1
```

```
  candidate   : IDQ = 2.000 mA, VGSQ = -2.000 V, VDSQ = 0.000 V
  Q-point     : none reported (fail-closed, design D1)
  saturation  : VDS = 0.000 V < VDS_sat = 2.000 V -> FAIL
  status      : MODEL_UNSATISFIABLE
  message     : MODEL_UNSATISFIABLE: VDS = 0.000 V < VDS_sat = 2.000 V -- Shockley saturation model not applicable, no Q-point reported
```

exit code = `3` — ไม่มีค่า Q-point ให้ผู้ใช้เอาไปใช้ต่อ (ดู Design Decision D1)

### 4) อินพุตผิด

```powershell
py src/self_bias.py --vdd 0
# INVALID_INPUT: VDD must be > 0, got 0.0          (exit code 2)

py src/jfet_model.py --vp 4
# INVALID_INPUT: VP must be a finite value < 0 V for an N-channel JFET, got 4.0 V
```

---

## CLI Parameters (Lab 05)

| Flag | Unit | Valid Range | Default | Module |
|---|---|---|---|---|
| `--idss` | `mA` | `> 0` | `8.0` | `jfet_model`, `self_bias` |
| `--vp` | `V` | `< 0` (`N-channel`) | `-4.0` | `jfet_model`, `self_bias` |
| `--vdd` | `V` | `> 0` | `15.0` | `self_bias` |
| `--rd` | `kOhm` | `> 0` | `2.0` | `self_bias` |
| `--rs` | `kOhm` | `>= 0` | `1.0` | `self_bias` |
| `--points` | `points` | `11..2001` | `201` | `jfet_model` (display only) |
| `--out` | `path` | — | `outputs/transfer_curve.png` | `jfet_model` |
| `--show` | `flag` | — | `off` | `jfet_model` |
| `--cross-check` | `flag` | — | `off` | `self_bias` (`bisection` vs `analytic`) |

**หน่วยที่ใช้ทั้งโปรเจกต์:** mA, kΩ, V — เพราะ `1 mA × 1 kΩ = 1 V` พอดี จึงไม่มีการแปลง SI
ภายใน และชื่อตัวแปรทุกตัวมีหน่วยต่อท้าย (`idss_ma`, `vp_v`, `rs_kohm`)

---

## ผลลัพธ์แบบมีโครงสร้าง (ใช้ต่อในโค้ด)

```python
import sys
sys.path.insert(0, "src")
from self_bias import resolve_q_point, SATURATION

result = resolve_q_point(idss_ma=8, vp_v=-4, vdd_v=15, rd_kohm=2, rs_kohm=1)
# {'status': 'SATURATION', 'idq_ma': 2.0, 'vgsq_v': -2.0, 'vdsq_v': 9.0,
#  'vds_sat_v': 2.0, 'vds_observed_v': 9.0,
#  'candidate_idq_ma': 2.0, 'candidate_vgsq_v': -2.0, 'candidate_vdsq_v': 9.0,
#  'message': 'valid Q-point: VDS = 9.000 V >= VDS_sat = 2.000 V'}
```

| Key | ความหมาย |
|---|---|
| `status` | `SATURATION` · `MODEL_UNSATISFIABLE` · `INVALID_INPUT` (exception) |
| `idq_ma` / `vgsq_v` / `vdsq_v` | Q-point — เป็น `None` เมื่อ `status != SATURATION` |
| `vds_sat_v`, `vds_observed_v` | หลักฐานการตรวจขอบเขต Saturation |
| `candidate_*` | ค่าจาก saturation model ที่ถูกปฏิเสธ (มีเฉพาะเพื่อการตรวจสอบ) |
| `cross_check` | มีเมื่อเรียกด้วย `cross_check=True` (bisection + ส่วนต่าง) |

**Exit codes:** `0` สำเร็จ/อยู่ใน Saturation · `2` อินพุตผิด (`INVALID_INPUT`) ·
`3` โมเดลใช้ไม่ได้ (`MODEL_UNSATISFIABLE`)

---

## โครงสร้างโปรเจกต์

```
jfet-analyzer/
├── README.md
├── .gitignore
├── src/
│   ├── jfet_model.py     # Shockley transfer model + plot (FR-01)
│   └── self_bias.py      # self-bias Q-point + region check (FR-02/FR-03)
├── docs/
│   ├── ideas.md          # ความคิดก่อนใช้ AI + AI review 3 รอบ (D1-D3)
│   ├── design.md         # FR/NFR, acceptance criteria, I/O contract, diagram
│   └── validation.md     # ผลรันจริง J1, J3, J4, J5 + manual + cross-check
└── outputs/
    └── transfer_curve.png
```

---

## Design decisions (สรุป)

| ID | Decision |
|---|---|
| **D1** | **Fail-closed** — ถ้า `VDS < VGS - VP` ไม่รายงาน Q-point, สถานะ `MODEL_UNSATISFIABLE`, exit 3, แสดง `VDS` เทียบ `VDS_sat` |
| **D2** | ตัด input `VGS sweep range` ออก — โดเมนฟิก `[VP, 0]`, `n_points = 201` เป็น display option |
| **D3** | Q-point ใช้ **analytic quadratic + กฎคัดราก** เป็นหลัก; **bisection** เป็น independent cross-check |

รายละเอียดและเหตุผลของแต่ละข้ออยู่ใน [`docs/ideas.md`](docs/ideas.md) และ
[`docs/design.md`](docs/design.md)

---

## การตรวจสอบ (validation)

`docs/validation.md` บันทึกผลรันจริง 6 เคสตามใบงาน (J1–J6) + เคสเสริม
พร้อมการคำนวณมือแบบ closed form, ตารางเทียบ analytic vs bisection และเคสอินพุตผิด
สรุป: ทุกเคส PASS — ตารางสรุป, กราฟ transfer curve และตัวอย่างการคำนวณมือ
แสดงอยู่ที่หัวข้อ [หลักฐานการตรวจสอบ](#หลักฐานการตรวจสอบ-lab-05-step-7) ด้านบน

---

## ข้อจำกัด

- ไม่แก้สมการ triode/ohmic region — เคสที่ `VDS < VDS_sat` จะได้ `MODEL_UNSATISFIABLE` แทน
- ไม่รองรับ P-channel, MOSFET, small-signal/AC, breakdown, อุณหภูมิ
- ไม่มี GUI/web framework (ตามสโคปใบงาน)
