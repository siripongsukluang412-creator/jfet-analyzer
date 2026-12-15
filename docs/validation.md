# Validation — N-channel JFET DC Analyzer

ENG29 2121 · Lab 05 · repo `jfet-analyzer`
บันทึกผลการรันจริงเทียบกับ **การคำนวณมือ (closed-form)** และ **independent cross-check (bisection)**

- วันที่รัน: 14 Dec 2026 (2569)
- Environment: Windows 11 · Python 3.13.0 · matplotlib 3.11.2 · `py -m pip` (ไม่มี pandas/scipy)
- นโยบาย tolerance: ค่าจาก analytic ถือว่า **exact** (ไม่ใส่ tolerance) — ใช้ tolerance
  เฉพาะ bisection cross-check ที่ `atol = 1e-6 mA` (ตาม design §7)
- Commit SHA: *(เติมตอน submit)*

---

## 1. สมการอ้างอิงสำหรับคำนวณมือ

```
Shockley (saturation only):  ID = IDSS * (1 - VGS/VP)^2 ,  VP <= VGS <= 0
Self-bias line            :  VGS = -ID * RS
Drain-source              :  VDS = VDD - ID * (RD + RS)
Saturation boundary       :  VDS(sat) = VGS - VP       (ต้องมี VDS >= VDS(sat))
```

แทน self-bias line ลงใน Shockley (`a = RS/|VP|`, หน่วย mA·kΩ/V):

```
IDSS*a^2 * ID^2 - (2*IDSS*a + 1) * ID + IDSS = 0
ID = [ (2*IDSS*a + 1) ± sqrt(4*IDSS*a + 1) ] / (2*IDSS*a^2)
```

**กฎคัดราก:** เก็บเฉพาะรากที่ `0 <= ID <= min(IDSS, |VP|/RS)` (เทียบเท่า `VP <= VGS <= 0`)
รากที่ใหญ่กว่าจะให้ `VGS < VP` ซึ่งเป็น non-physical root

---

## 2. สรุปผล (6 เคส J1–J6 + เคสเสริม)

| Case | Input | Expected | Observed | PASS/FAIL |
|---|---|---|---|---|
| **J1** | `IDSS=8, VP=-4, VGS=0` | `ID = 8.000 mA` (= IDSS) | `ID = 8.000 mA` | **PASS** |
| **J2** | `IDSS=8, VP=-4, VGS=VP=-4` | `ID = 0.000 mA` (cutoff) | `ID = 0.000 mA` | **PASS** |
| **J3** | `IDSS=8, VP=-4, VGS=-2` | `ID = 8(1-0.5)² = 2.000 mA` | `ID = 2.000 mA` | **PASS** |
| **J4** | `VDD=15, RD=2, RS=1, IDSS=8, VP=-4` | `IDQ=2.000 mA, VGSQ=-2.000 V, VDSQ=9.000 V, SATURATION` | `IDQ=2.000 mA, VGSQ=-2.000 V, VDSQ=9.000 V`, status `SATURATION` | **PASS** |
| **J5** | `VDD=6` (อื่นเดิม) | ไม่มี Q-point, `MODEL_UNSATISFIABLE`, `VDS=0 < VDS_sat=2` | `MODEL_UNSATISFIABLE`, `VDS=0.000 V < VDS_sat=2.000 V`, exit code 3 | **PASS** |
| **J6** | `--vp 4` และ `--vdd 0` | `INVALID_INPUT`, exit code 2 | `INVALID_INPUT: VP must be a finite value < 0 V ...` และ `INVALID_INPUT: VDD must be > 0, got 0.0`; exit 2 ทั้งคู่ | **PASS** |
| V6 | Stress cross-check (`IDSS=6.5, VP=-3.2, VDD=12, RD=1.5, RS=2.2`) | `IDQ=0.910234 mA` | `IDQ=0.910234 mA` | **PASS** |
| V7 | Degenerate `RS = 0` (`RS=0`, อื่นเดิม) | `ID=IDSS=8`, `VDS=-1` → fail-closed | ตรง, exit code 3 | **PASS** |
| V8 | Invalid input (`--vdd 0`) | error, exit ≠ 0 | `INVALID_INPUT`, exit 2 | **PASS** |
| V9 | Invalid model limit (`--vp 4`) | error, exit ≠ 0 | `INVALID_INPUT`, exit 2 | **PASS** |

---

## 3. หลักฐานรายเคส (คำสั่งที่รัน + ผลจริง)

### J1 / J2 / J3 — Shockley transfer curve

```powershell
py src/jfet_model.py --idss 8 --vp -4
```

ผลจริง (ตัดมาเฉพาะบรรทัดที่ใช้อ้างอิง):

```
  domain -4.000 V <= VGS <= 0.000 V, samples = 201
  endpoint IDSS  : VGS = 0.000 V -> ID = 8.000 mA
  check point    : VGS = -2.000 V -> ID = 2.000 mA
  endpoint cutoff: VGS = -4.000 V -> ID = 0.000 mA
```

คำนวณมือ:

```
J1 (endpoint, VGS = 0 V):
  ID = 8 * (1 - 0/(-4))^2 = 8 * (1 - 0)^2 = 8 * 1 = 8.000 mA

J2 (cutoff boundary, VGS = VP = -4 V):
  ID = 8 * (1 - (-4)/(-4))^2 = 8 * (1 - 1)^2 = 8 * 0 = 0.000 mA
  → ขอบโดเมนพอดี ไม่ raise error

J3 (Transfer, VGS = -2 V):
  ID = IDSS * (1 - VGS/VP)^2
     = 8 * (1 - (-2)/(-4))^2
     = 8 * (1 - 0.5)^2
     = 8 * 0.25
     = 2.000 mA
  เงื่อนไขโดเมน: VP (-4 V) <= VGS (-2 V) <= 0 V ✓ (saturation region)
```

หลักฐานประกอบ: `outputs/transfer_curve.png` — marker `VP = -4.000 V (cutoff, ID = 0 mA)`
และ `IDSS = 8.000 mA (VGS = 0 V)` ปรากฏบนกราฟตรงกับค่าที่คำนวณ

### J4 — Self-bias Q-point ในย่าน Saturation

```powershell
py src/self_bias.py --idss 8 --vp -4 --vdd 15 --rd 2 --rs 1 --cross-check
```

ผลจริง:

```
  self-bias a = RS/|VP| = 0.25000
  quadratic  : 0.500000*ID^2 -5.000000*ID +8.000000 = 0  (ID in mA)
  root #1    : ID = 2.000000 mA (VGS = -2.000 V) -> PHYSICAL
  root #2    : ID = 8.000000 mA (VGS = -8.000 V) -> rejected: VGS < VP
  candidate   : IDQ = 2.000 mA, VGSQ = -2.000 V, VDSQ = 9.000 V
  Q-point     : IDQ = 2.000 mA, VGSQ = -2.000 V, VDSQ = 9.000 V
  saturation  : VDS = 9.000 V >= VDS_sat = 2.000 V -> PASS
  cross-check : bisection IDQ = 2.000000000 mA (1 iterations), |analytic - bisection| = 0.000e+00 mA (atol 1e-06) -> PASS
  status      : SATURATION
exit=0
```

คำนวณมือ:

```
a = RS/|VP| = 1/4 = 0.25
0.5*ID^2 - 5*ID + 8 = 0
  ×2  →  ID^2 - 10*ID + 16 = 0  →  (ID - 2)(ID - 8) = 0
  รากที่ 1: ID = 2 mA → VGS = -ID*RS = -2 V
            ตรวจ VP <= VGS <= 0: -4 <= -2 <= 0 ✓ → PHYSICAL ROOT (เก็บ)
  รากที่ 2: ID = 8 mA → VGS = -8 V
            ตรวจ VP <= VGS <= 0: -8 < VP (-4) ✗ → REJECT (non-physical root)
IDQ  = 2.000 mA
VGSQ = -2.000 * 1 = -2.000 V
VDSQ = 15 - 2*(2+1) = 9.000 V
VDS_sat = VGSQ - VP = -2 - (-4) = 2.000 V
  ตรวจ saturation: VDSQ = 9.000 V >= VDS_sat = 2.000 V → PASS ✓
```

### J5 — `VDD = 6 V`: saturation model ใช้ไม่ได้ (fail-closed)

```powershell
py src/self_bias.py --idss 8 --vp -4 --vdd 6 --rd 2 --rs 1 --cross-check
```

ผลจริง:

```
  candidate   : IDQ = 2.000 mA, VGSQ = -2.000 V, VDSQ = 0.000 V
  Q-point     : none reported (fail-closed, design D1)
  saturation  : VDS = 0.000 V < VDS_sat = 2.000 V -> FAIL
  cross-check : bisection IDQ = 2.000000000 mA (1 iterations), |analytic - bisection| = 0.000e+00 mA (atol 1e-06) -> PASS
  status      : MODEL_UNSATISFIABLE
  message     : MODEL_UNSATISFIABLE: VDS = 0.000 V < VDS_sat = 2.000 V -- Shockley saturation model not applicable, no Q-point reported
exit=3
```

คำนวณมือ:

```
สมการเดิม (ไม่ขึ้นกับ VDD) → IDQ = 2 mA, VGSQ = -2 V
VDSQ = 6 - 2*(2+1) = 0.000 V
VDS_sat = 2.000 V   →  0.000 < 2.000  → วงจรอยู่โซน ohmic/triode
=> สมการ Shockley ทั้งสมการใช้ไม่ได้: ต้องไม่รายงาน Q-point (exit ≠ 0) ✓
```

**หมายเหตุวิศวกรรม:** ตัวเลข `IDQ = 2 mA` ปรากฏในผลลัพธ์เฉพาะในบรรทัด `candidate` เพื่อเป็น
หลักฐานอ้างอิง โครงสร้างผลลัพธ์ (dict) ยังคง `idq_ma = None` ตาม D1 — ผู้ใช้เรียก API
จะไม่ได้รับค่า Q-point ที่ผิดย่านติดมือไปใช้

### V6 — Cross-check กับเคสที่ค่าหารไม่ลงตัว (bisection ทำงานจริง 41 รอบ)

```powershell
py src/self_bias.py --idss 6.5 --vp -3.2 --vdd 12 --rd 1.5 --rs 2.2 --cross-check
```

ผลจริง:

```
  self-bias a = RS/|VP| = 0.68750
  quadratic  : 3.072266*ID^2 -9.937500*ID +6.500000 = 0  (ID in mA)
  root #1    : ID = 0.910234 mA (VGS = -2.003 V) -> PHYSICAL
  root #2    : ID = 2.324349 mA (VGS = -5.114 V) -> rejected: VGS < VP
  Q-point     : IDQ = 0.910 mA, VGSQ = -2.003 V, VDSQ = 8.632 V
  saturation  : VDS = 8.632 V >= VDS_sat = 1.197 V -> PASS
  cross-check : bisection IDQ = 0.910234316 mA (41 iterations), |analytic - bisection| = 1.856e-13 mA (atol 1e-06) -> PASS
  status      : SATURATION
exit=0
```

คำนวณมือ (closed form):

```
a = 2.2/3.2 = 0.6875
A = 6.5 * 0.6875^2 = 3.072265625
B = -(2*6.5*0.6875 + 1) = -9.9375
C = 6.5
disc = B^2 - 4AC = 98.7539 - 79.8789 = 18.875   -> sqrt = 4.34454
ID(phys)  = (9.9375 - 4.34454) / (2*3.072266) = 5.59296 / 6.144531 = 0.910234 mA
ID(reject)= (9.9375 + 4.34454) / 6.144531    = 2.324349 mA  (VGS = -5.114 V < VP)
VGSQ = -0.910234*2.2 = -2.002515 V
VDSQ = 12 - 0.910234*(1.5+2.2) = 12 - 3.367866 = 8.632134 V
VDS_sat = -2.002515 - (-3.2) = 1.197485 V   -> 8.632 >= 1.197  ✓
```

### V7 — Degenerate `RS = 0`

```powershell
py src/self_bias.py --idss 8 --vp -4 --vdd 15 --rd 2 --rs 0
```

ผลจริง:

```
  self-bias  : RS = 0 -> VGS = 0 V, ID = IDSS (degenerate case)
  candidate   : IDQ = 8.000 mA, VGSQ = 0.000 V, VDSQ = -1.000 V
  Q-point     : none reported (fail-closed, design D1)
  saturation  : VDS = -1.000 V < VDS_sat = 4.000 V -> FAIL
  status      : MODEL_UNSATISFIABLE
exit=3
```

คำนวณมือ: `RS = 0` → `VGS = 0` → `ID = IDSS = 8 mA`; `VDS = 15 - 8*2 = -1 V` ซึ่งเป็นไปไม่ได้
ในทางกายภาพ (ไม่มีการหารด้วยศูนย์) → fail-closed ถูกต้อง

### J6 / V8 / V9 — Input validation (FR-03)

```powershell
py src/jfet_model.py --vp 4
py src/self_bias.py --vdd 0
```

ผลจริง:

```text
INVALID_INPUT: VP must be a finite value < 0 V for an N-channel JFET, got 4.0 V
exit=2

INVALID_INPUT: VDD must be > 0, got 0.0
exit=2
```

---

## 4. Cross-check: Analytic vs Bisection

bisection แก้ `f(ID) = ID - IDSS*(1 - a*ID)^2 = 0` บน bracket `[0, min(IDSS, |VP|/RS)]`
โดย `f(0) = -IDSS < 0` และ `f(upper) > 0` เสมอ (พิสูจน์ใน docstring ของ `bisect_self_bias`)

| เคส | Analytic `IDQ` (mA) | Bisection `IDQ` (mA) | \|diff\| (mA) | iterations | ผล |
|---|---|---|---|---|---|
| J4 | 2.000000000 | 2.000000000 | 0.000e+00 | 1 | PASS |
| J5 (candidate) | 2.000000000 | 2.000000000 | 0.000e+00 | 1 | PASS |
| V6 | 0.910234000 | 0.910234316 | 1.856e-13 | 41 | PASS |
| V7 (`RS=0`) | 8.000000000 | 8.000000000 | 0.000e+00 | 0 (special case) | PASS |

ทั้งสองวิธีให้ผลตรงกันในระดับ machine precision → ยืนยันว่าการแก้ quadratic + กฎคัดราก
ไม่ได้เลือกผิดราก และ bisection ไม่ได้ล็อกเข้าที่คำตอบเดียวกันด้วยอคติของรูปแบบสมการ

**ข้อสังเกต:** J4/J5 บรรจบใน 1 รอบเพราะจุดกึ่งกลางของ bracket (`ID = 2 mA`) เป็นรากพอดี
จึงเพิ่ม V6 ซึ่งค่าหารไม่ลงตัวเพื่อให้เห็นการลู่เข้าจริง (41 รอบ)

---

## 5. ข้อจำกัดที่ตรวจสอบแล้วว่า *ไม่* ถูกอ้างเกินจริง

| ข้อจำกัด | การจัดการ |
|---|---|
| Triode/ohmic region | ไม่แก้สมการ triode; คืน `MODEL_UNSATISFIABLE` แทน (future work) |
| `VGS > 0` / `VP >= 0` | `INVALID_INPUT` (gate–channel diode นำ, โมเดลไม่ครอบคลุม) |
| Breakdown / temperature | นอกสโคป ไม่มีการกล่าวอ้างในผลลัพธ์ |
| `VDS < 0` | fail-closed + ข้อความ "not physically realizable" (เคส V7) |
| `RS = 0` | จัดการเป็น special case ไม่หารด้วยศูนย์ (เคส V7) |
| พล็อตกราฟ | โดเมนฟิก `[VP, 0]` จึงไม่มีจุดนอกย่านโมเดล (design D2) |

---

## 6. วิธีรันซ้ำ (reproducibility)

```powershell
py -m pip install matplotlib          # dependency เดียว
py src/jfet_model.py --idss 8 --vp -4
py src/self_bias.py --idss 8 --vp -4 --vdd 15 --rd 2 --rs 1 --cross-check
py src/self_bias.py --idss 8 --vp -4 --vdd 6  --rd 2 --rs 1 --cross-check
```

ผลลัพธ์ deterministic: analytic เป็น closed form, `n_points = 201` คงที่, และกราฟบันทึกด้วย
Agg backend โดยไม่พึ่งหน้าจอ
