# Design — N-channel JFET DC Analyzer (CLI)

ENG29 2121 Computer Programming for Electrical Engineers · Lab 05
Individual project · repo `jfet-analyzer` · status: **reviewed and approved by the student owner (14 Dec 2026)**

ที่มาของการตัดสินใจ: [`ideas.md`](./ideas.md) (ความคิดก่อนใช้ AI → AI review 3 รอบ → D1/D2/D3)

---

## 1. Problem Statement

การหาจุดทำงาน (Q-point) ของวงจร N-channel JFET self-bias ด้วยมือต้องแก้สมการ
quadratic จาก Shockley transfer equation ร่วมกับสมการ self-bias `VGS = −ID·RS`
ซึ่งมี pitfalls สองข้อที่ตรวจด้วยตาเปล่าได้ยาก:

1. **Non-physical root** — รากหนึ่งของ quadratic ให้ `VGS < VP` ซึ่งอยู่นอกโดเมน
   ของโมเดล (เช่น IDSS = 8 mA, VP = −4 V, RS = 1 kΩ ให้ราก 2 mA และ 8 mA โดยราก
   8 mA ให้ `VGS = −8 V` ซึ่งเป็นไปไม่ได้ทางฟิสิกส์)
2. **Saturation boundary** — แม้ได้รากที่ถูกต้องแล้ว ถ้า `VDS < VGS − VP` วงจรอยู่ใน
   ohmic/triode region ซึ่งสมการ Shockley **ทั้งสมการ** ใช้ไม่ได้

เครื่องมือ CLI นี้พล็อต Shockley transfer curve ในโดเมนที่ใช้ได้, แก้หา self-bias
Q-point พร้อมคัดรากที่ไม่เชิงฟิสิกส์, และ **refuse to report** Q-point เมื่อเงื่อนไข
Saturation ไม่ผ่าน (fail-closed) พร้อมแสดงหลักฐานเชิงตัวเลขให้ตรวจสอบได้

---

## 2. Scope

**In scope**

- N-channel JFET เท่านั้น, DC, ย่าน Saturation
- Shockley transfer characteristic: `ID = IDSS·(1 − VGS/VP)²` บน `VP ≤ VGS ≤ 0`
- DC self-bias Q-point (gate grounded ผ่าน RG, `IG ≈ 0`)
- Python CLI + matplotlib (ไฟล์ PNG), ไม่มี GUI/web

**Out of scope**

P-channel JFET · MOSFET · small-signal/AC analysis · triode-region equation ·
temperature/breakdown effects · web framework · ngspice · pandas/scipy/Playwright

---

## 3. Functional Requirements

### FR-01 — Transfer curve (Step 5)

ระบบต้องคำนวณและพล็อต `ID(VGS) = IDSS·(1 − VGS/VP)²` (ID เป็น mA, VGS เป็น V)
บนโดเมนปิด `[VP, 0]` ด้วย `n_points` จุด (default 201) และบันทึกเป็น
`outputs/transfer_curve.png` โดยกราฟต้องมี:

- แกน x = `VGS (V)`, แกน y = `ID (mA)`, ระบุหน่วยชัดเจน
- จุดปลายทั้งสอง: `VGS = 0 → ID = IDSS` และ `VGS = VP → ID = 0` (cutoff)
- สมการที่ใช้กำกับบนกราฟ

### FR-02 — Self-bias Q-point (Step 6)

ระบบต้องแก้ `ID = IDSS·(1 − a·ID)²` โดย `a = RS/|VP|` แบบ **analytic quadratic**
พร้อมคัดรากด้วยกฎ `0 ≤ ID ≤ min(IDSS, |VP|/RS)` แล้วรายงาน
`IDQ (mA)`, `VGSQ (V)` (= `−IDQ·RS`), `VDSQ (V)` (= `VDD − IDQ·(RD + RS)`)
และต้องจัดการ `RS = 0` (สมการยุบเป็น `ID = IDSS`, ห้ามหารด้วยศูนย์) เป็นกรณีพิเศษ

### FR-03 — Region classification & validation (fail-closed)

ระบบต้องตรวจ `VDS ≥ VDS(sat)` โดย `VDS(sat) = VGSQ − VP` และ

- ผ่าน → รายงาน Q-point พร้อมสถานะ `SATURATION`
- ไม่ผ่าน → **ไม่รายงาน Q-point**, สถานะ `MODEL_UNSATISFIABLE`, แสดง
  `VDS_observed` เทียบ `VDS_sat`, exit code ≠ 0
- input ผิด (`IDSS ≤ 0`, `VP ≥ 0`, `VGS > 0`, `RD ≤ 0`, `RS < 0`, `VDD ≤ 0`,
  ค่าไม่ใช่จำนวนจริงจำกัด) → สถานะ `INVALID_INPUT`, ข้อความบอกชื่อพารามิเตอร์
  และช่วงที่ยอมรับ, exit code ≠ 0

---

## 4. Non-functional Requirements

### NFR-01 — Dependency & reproducibility

ต้องรันได้ด้วย **Python 3.10+ standard library + matplotlib เท่านั้น** (ไม่มี
pandas/scipy/Flask/ngspice) ผลลัพธ์ต้อง deterministic: input เดิมให้กราฟและตัวเลขเดิม
ทุกครั้ง และต้องรันแบบ headless ได้ (Agg backend) สำหรับเครื่องที่ไม่มีจอ

### NFR-02 — Unit discipline & no silent failure

ทุกชื่อตัวแปรและทุกข้อความ output ต้องมีหน่วยกำกับ (`_ma`, `_v`, `_kohm`)
ห้าม clamp หรือเดาค่าแทนผู้ใช้ (invalid ต้อง error ไม่ใช่ปรับให้ผ่าน) และห้าม
รายงานค่าที่โมเดลไม่รองรับโดยไม่มีสถานะระบุ (ดู D1)

---

## 5. Acceptance Criteria

พารามิเตอร์อ้างอิงชุดเดียว: `IDSS = 8 mA`, `VP = −4 V`, `VDD = 15 V`,
`RD = 2 kΩ`, `RS = 1 kΩ`

| AC | ที่มา | Input / Action | Expected (ค่าปิดรูป) | หลักฐาน |
|---|---|---|---|---|
| **AC-01** | J1 + J3 | สร้าง transfer curve | `ID(VGS=0) = 8.000 mA` (= IDSS), `ID(VGS=−2) = 2.000 mA`, จำนวนจุด 201, ปลายทั้งสองมีอยู่ในข้อมูล | `outputs/transfer_curve.png` + stdout |
| **AC-02** | J2 | ประเมินที่ `VGS = VP` | `ID = 0.000 mA` (cutoff) และไม่ raise error ที่ขอบโดเมน | stdout / test |
| **AC-03** | J4 | `VDD = 15 V, RD = 2, RS = 1` | `IDQ = 2.000 mA`, `VGSQ = −2.000 V`, `VDSQ = 9.000 V`, `VDS_sat = 2.000 V`, สถานะ `SATURATION` (ราก 8 mA ต้องถูกคัดออก) | stdout + `validation.md` |
| **AC-04** | J5 | `VDD = 6 V` (อื่นเดิม) | **ไม่มี Q-point ในผลลัพธ์**, สถานะ `MODEL_UNSATISFIABLE`, แสดง `VDS = 0.000 V` กับ `VDS_sat = 2.000 V`, exit code ≠ 0 | stdout/stderr + `validation.md` |

> J6 (input validation) ถูกบังคับโดย FR-03 และจะถูกบันทึกเพิ่มเป็นเคสที่ 5 ใน
> `docs/validation.md` (ใบงานกำหนดขั้นต่ำ 4 เคส; AC ทางการคือ 4 เคสข้างบน)

---

## 6. Input / Output Contract

### 6.1 Input contract

| Parameter | CLI flag | Unit | Type | Valid range | Default | หมายเหตุ |
|---|---|---|---|---|---|---|
| `IDSS` | `--idss` | mA | float | `> 0` | `8.0` | กระแส drain ที่ `VGS = 0` |
| `VP` | `--vp` | V | float | `< 0` | `-4.0` | pinch-off / `VGS(off)` ของ N-channel (ค่าลบ) |
| `VDD` | `--vdd` | V | float | `> 0` | `15.0` | ใช้ใน FR-02/FR-03 |
| `RD` | `--rd` | kΩ | float | `> 0` | `2.0` | drain resistor |
| `RS` | `--rs` | kΩ | float | `>= 0` | `1.0` | source resistor (`0` = special case) |
| `n_points` | `--points` | จุด | int | `11..2001` | `201` | **display only** (D2), ไม่กระทบค่าทางวิศวกรรม |
| `out` | `--out` | path | str | — | `outputs/transfer_curve.png` | ปลายทางไฟล์กราฟ |

`VGS` ไม่ใช่ input อีกต่อไป: โดเมนฟิกที่ `[VP, 0]` ตาม D2 (ตัดสองแหล่งความจริงออก)

### 6.2 Unit convention (ภายในทั้งโปรเจกต์)

หน่วยคำนวณคือ **mA / kΩ / V** โดย `1 mA × 1 kΩ = 1 V` พอดี จึงไม่มีการแปลง SI
ภายในเลย — ตัวเลขที่ผู้ใช้กรอกไหลเข้าสมการตรง ๆ และชื่อตัวแปรทุกตัวลงท้ายด้วยหน่วย
(`idss_ma`, `vp_v`, `rs_kohm`) เพื่อกันการปน A กับ mA

### 6.3 Output contract

| Output | รูปแบบ | หมายเหตุ |
|---|---|---|
| Transfer curve | `outputs/transfer_curve.png` (PNG, ≥ 96 dpi) | FR-01 |
| Summary | stdout, บรรทัดละค่า: `IDSS`, `VP`, โดเมน, จุดปลาย 2 จุด, path ของไฟล์ | อ่านด้วยตาและ grep ได้ |
| Q-point result (Step 6) | dict: `idq_ma`, `vgsq_v`, `vdsq_v`, `vds_sat_v`, `status`, `message` | ค่าเป็น float, ปัดแสดงผล 3 ตำแหน่ง |
| Status enum | `SATURATION` \| `MODEL_UNSATISFIABLE` \| `INVALID_INPUT` | D1 |
| Exit codes | `0` ok · `2` `INVALID_INPUT` · `3` `MODEL_UNSATISFIABLE` | warning ไป stderr, ผลลัพธ์ปกติไป stdout |

---

## 7. Design Decisions

| ID | Decision | Alternative ที่ปฏิเสธ/เลื่อน | เหตุผล |
|---|---|---|---|
| **D1** | **Fail-closed** เมื่อ `VDS < VGS − VP`: ไม่มี Q-point, `MODEL_UNSATISFIABLE` + หลักฐาน `VDS` vs `VDS_sat` | B: รายงาน candidate พร้อม flag, C: แก้สมการ triode | ตรงข้อกำหนดใบงาน, กันการนำค่าผิดไปใช้ต่อ, C เป็น scope creep |
| **D2** | ตัด `VGS sweep range`, ฟิกโดเมน `[VP, 0]`, `n_points` เป็น display option | B: plot window, C: sweep อิสระ + NaN mask | ลบแหล่งความจริงซ้อน, ลด validation branch, Q marker เห็นเสมอ |
| **D3** | Q-point ด้วย analytic quadratic + กฎคัดราก; bisection เป็น cross-check ใน `validation.md` | B: bisection ใน production | ค่าปิดรูป deterministic, AC เขียนค่าคาดหวังตรง ๆ, ยังได้หลักฐานยืนยันสองวิธี |

**Tolerance policy:** ค่าจาก analytic ถือว่า exact (ไม่มี tolerance ใน AC) —
ใช้ tolerance เฉพาะ (ก) การปัดเศษเพื่อแสดงผล 3 ตำแหน่ง และ (ข) bisection cross-check
`atol = 1e-6 mA` ซึ่งอยู่เฉพาะในเอกสารตรวจสอบ ไม่เข้า production path

---

## 8. Architecture / Data Flow

```mermaid
flowchart LR
    U["User inputs<br/>IDSS (mA), VP (V)&lt;0<br/>VDD (V), RD (kOhm), RS (kOhm)"]
    V["Validate<br/>types, ranges<br/>IDSS&gt;0, VP&lt;0"]
    T["Transfer Model<br/>src/jfet_model.py<br/>ID = IDSS(1 - VGS/VP)^2<br/>domain VP &lt;= VGS &lt;= 0"]
    S["Self-Bias Solver<br/>src/self_bias.py<br/>VGS = -ID*RS<br/>analytic quadratic + root filter"]
    R["Region Classifier<br/>VDS vs VDS_sat = VGS - VP"]
    P["Result + Plot<br/>Q-point table<br/>outputs/transfer_curve.png"]
    E["INVALID_INPUT<br/>stderr + exit 2"]
    W["MODEL_UNSATISFIABLE<br/>no Q-point + VDS vs VDS_sat<br/>stderr + exit 3"]

    U --> V
    V -->|valid| T
    V -->|invalid| E
    T --> S
    S --> R
    R -->|SATURATION| P
    R -->|VDS &lt; VDS_sat| W
```

### Module boundaries

| ไฟล์ | หน้าที่ | ห้ามทำ |
|---|---|---|
| `src/jfet_model.py` | validate พารามิเตอร์, `shockley_id()`, `sweep_vgs()`, `transfer_curve()`, พล็อต PNG | ไม่รู้จัก `VDD/RD/RS`, ไม่แก้สมการ Q-point |
| `src/self_bias.py` (Step 6) | `solve_q_point()` analytic quadratic + คัดราก, `classify_region()` | ไม่วาดกราฟ, ไม่ parse CLI |
| CLI entry | parse args → เรียกโมดูล → พิมพ์ผล → ตั้ง exit code | ไม่มีสมการฟิสิกส์อยู่ในไฟล์ CLI |

---

## 9. Traceability (rubric → artefact)

| Rubric | หลักฐาน |
|---|---|
| Individual brainstorm + scope/requirements (2) | `docs/ideas.md` (Before AI) + §1–§5 ในเอกสารนี้ |
| Architecture / data contract (2) | §6 contract + §8 diagram + module boundaries |
| Working Python transfer + self-bias + Q-point + warning (3) | `src/jfet_model.py`, `src/self_bias.py`, `outputs/transfer_curve.png` |
| Engineering verification / physical region (2) | `docs/validation.md` (AC-01…AC-04 + bisection cross-check) |
| GitHub / README / reproducibility (1) | repo public ใหม่ `jfet-analyzer`, README, commit SHA |

## 10. Future work (นอกสโคป Lab 05)

Triode-region equation สำหรับ Q-point จริงในย่าน ohmic · plot window/zoom ·
Ch-Shockley parameter extraction จาก datasheet curve · P-channel และ MOSFET
