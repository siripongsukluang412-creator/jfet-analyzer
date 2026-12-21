# FET Bias & Q-Point Analyzer (Lab 06 · Web UI + Lab 05 CLI)

ต่อยอดจากโปรเจกต์ **Lab 05 (`jfet-analyzer`)** สู่ระบบ **Interactive Web UI** สำหรับวิเคราะห์จุดทำงาน DC (`IDQ`, `VGSQ`, `VDSQ`) ของ **N-channel FET ทั้ง 3 ตระกูล** (**JFET, d-MOSFET, e-MOSFET**) และ **วงจรไบอัส 4 รูปแบบ** (**Fixed Bias, Self-Bias, Voltage-Divider Bias, Drain-to-Gate Feedback Bias**) ครอบคลุมกรณีศึกษา **EE01–EE09** ตามข้อกำหนด Lab 06 · ENG29 2121

## วิธีเปิดใช้งาน Web UI (Lab 06)

ระบบ Web UI พัฒนาด้วย HTML/CSS/ES Modules แบบ Client-side ล้วน (ไม่ต้องติดตั้ง Dependency หรือ Build เพิ่ม) สามารถเปิดใช้งานผ่าน Local Web Server ได้ดังนี้:

1. **VS Code Live Server**: เปิดโฟลเดอร์โปรเจกต์ใน VS Code แล้วคลิกขวาที่ `index.html` → เลือก **Open with Live Server**
2. **Python HTTP Server**: รัน `py -m http.server 8000` (หรือ `python -m http.server 8000`) ในโฟลเดอร์โปรเจกต์ แล้วเปิดเบราว์เซอร์ไปที่ `http://localhost:8000/`

## ความสามารถหลัก (Lab 06)

- **ครอบคลุม EE01–EE09**:
  - **JFET**: Fixed Bias (`EE01`), Self-Bias (`EE02`), Voltage-Divider Bias (`EE03`)
  - **d-MOSFET**: Fixed Bias (`EE04`, รองรับ `VGS > 0`), Self-Bias (`EE05`), Voltage-Divider Bias (`EE06`)
  - **e-MOSFET**: Fixed Bias (`EE07`), Voltage-Divider Bias (`EE08`), Drain-to-Gate Feedback Bias (`EE09`)
- **การแก้สมการและคัดเลือกรากทางฟิสิกส์**: คำนวณแบบ Analytic Quadratic พร้อม Cross-check ด้วย Bisection, คัดรากที่ไม่เชิงฟิสิกส์ออก, รายงาน Node Voltages (`VG`, `VS`, `VD`), และตรวจย่านการทำงาน (`SATURATION`, `CUTOFF`, `MODEL_UNSATISFIABLE` เมื่อเข้า Ohmic หรือ JFET Forward Gate, `INVALID_INPUT`)
- **Live SVG Schematic**: วาดสัญลักษณ์ JFET / d-MOSFET / e-MOSFET แยกตามชนิดอุปกรณ์และวงจรไบอัส พร้อมค่า Node Voltage แบบเรียลไทม์
- **กราฟทางวิศวกรรม**:
  - **A · Transfer Characteristic × Bias Line** แสดงจุดตัด `(VGSQ, IDQ)`
  - **B · DC Drain Load Line** แสดง `(VDSQ, IDQ)` และขอบเขต `VDS(sat)`
- **ชุดตรวจสอบในตัว**: กดปุ่ม **"ตรวจสมการ EE01–EE09"** ที่มุมขวาบนเพื่อรันการทดสอบทั้ง 13 กรณี (EE01–EE09, Cutoff, Ohmic, Forward Gate, Invalid Input)

### โครงสร้างไฟล์ Web UI (Lab 06)

- `index.html` — หน้าเว็บหลัก
- `css/style.css` — สไตล์และการจัดวางหน้าจอ
- `js/fet-solver.js` — ตัวแก้สมการ DC Q-point, การตรวจย่าน Saturation/Cutoff, และ Bisection Cross-check
- `js/schematic.js` — ตัวสร้างแผนภาพวงจร SVG แบบไดนามิก
- `js/charts.js` — ตัวสร้างกราฟ Transfer Curve × Bias Line และ DC Drain Load Line
- `js/app.js` — ตัวควบคุม UI, Presets EE01–EE09, Sliders และชุดทดสอบในตัว

---

# N-channel JFET DC Analyzer (CLI · Lab 05)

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

## พารามิเตอร์

| Flag | หน่วย | พิสัยที่ยอมรับ | Default | ใช้กับ |
|---|---|---|---|---|
| `--idss` | mA | `> 0` | `8.0` | ทั้งสองโมดูล |
| `--vp` | V | `< 0` (N-channel) | `-4.0` | ทั้งสองโมดูล |
| `--vdd` | V | `> 0` | `15.0` | `self_bias` |
| `--rd` | kΩ | `> 0` | `2.0` | `self_bias` |
| `--rs` | kΩ | `>= 0` | `1.0` | `self_bias` |
| `--points` | จุด | `11..2001` | `201` | `jfet_model` (แสดงผลเท่านั้น) |
| `--out` | path | — | `outputs/transfer_curve.png` | `jfet_model` |
| `--show` | — | — | ปิด | `jfet_model` |
| `--cross-check` | — | — | ปิด | `self_bias` (bisection เทียบ analytic) |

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
