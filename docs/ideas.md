# Ideas — N-channel JFET DC Analyzer (Lab 05)

ENG29 2121 Computer Programming for Electrical Engineers
Individual project · repo: `jfet-analyzer` · 14 Dec 2026 (2569)

> เอกสารนี้แยกสองส่วนชัดเจน: **ส่วนที่ 1 เขียนโดยนักศึกษาก่อนใช้ AI** และ
> **ส่วนที่ 2 คือผล AI Review** ที่ใช้เป็น reviewer (ไม่ใช่เจ้าของโปรเจกต์)
> การตัดสินใจทุกข้อในส่วนที่ 3 เป็นของนักศึกษา

---

## ส่วนที่ 1 — ความคิดของฉัน (Before AI)

**Project Name:** N-channel JFET DC Analyzer (CLI)

**Users:** นักศึกษา Electrical Engineering ที่ต้องการวิเคราะห์ DC transfer
characteristic ของ N-channel JFET และตรวจสอบ Q-point ของวงจร self-bias

**Problem Statement:** การคำนวณ Q-point ของวงจร JFET self-bias ด้วยมือต้องแก้
สมการ quadratic ซึ่งเสี่ยงเลือก "รากที่ไม่ใช่คำตอบเชิงฟิสิกส์" (non-physical root)
หรือมองข้ามการละเมิดขอบเขต Saturation เครื่องมือ CLI นี้พล็อตเส้นโค้ง Shockley
transfer curve และหา DC self-bias Q-point พร้อมเตือนเมื่อเงื่อนไขการทำงานอยู่นอก
ช่วงที่โมเดลใช้ได้

**Inputs:** `IDSS` (mA), `VP` (V, ค่าลบ), `VGS sweep range` (V), `VDD` (V),
`RD` (kΩ), `RS` (kΩ)

**Outputs:** Transfer curve plot (ID ในหน่วย mA เทียบกับ VGS ในหน่วย V),
ค่า Q-point (`IDQ`, `VGSQ`, `VDSQ`) และสถานะ operating region
(Saturation / Warning)

**Minimum Features:**

1. คำนวณและพล็อต Shockley transfer characteristic ในช่วง `VP ≤ VGS ≤ 0`
2. แก้หา self-bias Q-point ที่เป็นรากเชิงฟิสิกส์ (`VGS = -ID·RS`)
3. ตรวจเงื่อนไข Saturation (`VDS ≥ VGS − VP`)

**Out-of-Scope:** P-channel JFET, MOSFET, small-signal AC analysis,
web/GUI framework

---

## ส่วนที่ 2 — AI Review

### 2.0 หมายเหตุเรื่องบทบาท

Prompt ที่ใช้คือ *"Use the brainstorming skill as a reviewer, not the project owner"*
ใน environment ที่ใช้ไม่มี skill ชื่อ `brainstorming` ติดตั้งอยู่ จึงทำหน้าที่เป็น
**reviewer โดยตรง**: ถามทีละคำถาม ไม่เขียนโค้ด ไม่ตัดสินใจแทน และรอการอนุมัติจาก
นักศึกษา ส่วนนี้คือบันทึกการรีวิวนั้น

ใบงาน Lab 05 ใช้อ้างอิงข้อบังคับ: 3 FR · 2 NFR · 4 Acceptance Criteria ·
Input/Output Contract · Architecture Diagram · dependency จำกัดที่
Python standard library + matplotlib (ห้าม pandas / scipy / Flask / ngspice)

### 2.1 ช่องว่างที่ reviewer ตรวจพบ

**[MISSING] — Requirements ยังไม่ครบตามใบงาน**

- ไม่มี Non-functional Requirements (ต้องมี 2 ข้อ)
- ไม่มี Acceptance Criteria ในสโคปของตัวเอง (ใบงานให้ J1–J6 มา ต้องรับมาเป็นของตัวเอง)
- ไม่มี Input/Output Contract: ชนิดข้อมูล พิสัยที่ยอมรับ หน่วยภายใน รูปแบบ error
  message และ exit code
- ไม่ระบุ output artifact (ไฟล์รูป) และไม่ระบุว่า warning ออกทาง stdout หรือ stderr

**[CONSTRAINT] — ขอบเขตความใช้ได้ของโมเดลที่สโคปเดิมยังไม่ครอบคลุม**

- สมการ quadratic มี 2 ราก ต้องมี **กฎคัดราก** ชัดเจน: เก็บรากเดียวที่ทำให้
  `VP ≤ VGS ≤ 0` (เทียบเท่า `0 ≤ ID ≤ min(IDSS, |VP|/RS)`)
- `VP ≥ 0` และ `VGS > 0` ทำให้โมเดลใช้ไม่ได้ (gate–channel diode นำ) ต้องถูกปฏิเสธ
  ไม่ใช่ปล่อยให้คำนวณต่อ
- **`VDS` ต่ำกว่า `VDS(sat) = VGS − VP` หมายถึงวงจรเข้า ohmic/triode region
  ซึ่งสมการ Shockley ทั้งสมการใช้ไม่ได้** — ไม่ใช่แค่ "ตัวเลข warning" แต่ต้องไม่
  รายงาน Q-point เลย
- หน่วย `mA × kΩ = V` พอดี ถ้าปน A กับ mA จะผิดแบบเงียบ ๆ ต้องกำหนด convention
  ภายในหนึ่งแบบเดียว
- `RS = 0` ทำให้สมการ self-bias ยุบเป็น `ID = IDSS` (ต้องไม่หารด้วยศูนย์)

**[AMBIGUOUS] — Input/Output**

- `VGS sweep range` ซ้ำซ้อนกับ `VP` (สองแหล่งความจริง) เช่น `VP = −4 V` แต่ขอ sweep
  `[−5, 0]` ย่อมมีช่วงที่ไม่ใช่ฟิสิกส์
- ไม่ระบุ resolution (จำนวนจุด) ของกราฟ
- "Saturation / Warning" หยาบเกินไป ไม่แยกสาเหตุของความล้มเหลว (input ผิด vs
  โมเดลใช้ไม่ได้)
- ถ้า Q-point อยู่นอกช่วง sweep ที่ผู้ใช้กำหนด จะวาด marker ไม่ได้

### 2.2 หลักฐานเชิงตัวเลข (คำนวณด้วยมือเพื่อยืนยันว่า J5 ไม่ใช่เรื่อง cosmetic)

J4 — `VDD = 15 V, RD = 2 kΩ, RS = 1 kΩ, IDSS = 8 mA, VP = −4 V`
`ID² − 10·ID + 16 = 0` → ราก `ID = 2 mA` และ `ID = 8 mA`
ราก 8 mA ให้ `VGS = −8 V < VP` → **เป็น non-physical root ที่ต้องถูกคัดออก**
รากที่ถูกต้อง: `IDQ = 2 mA`, `VGSQ = −2 V`, `VDSQ = 15 − 2(2+1) = 9 V`,
`VDS(sat) = VGS − VP = 2 V` → `9 ≥ 2` → **Saturation**

J5 — ลด `VDD` เหลือ `6 V` (พารามิเตอร์อื่นเดิม)
รากเชิงคณิตยังเป็น `IDQ = 2 mA`, `VGSQ = −2 V` แต่ `VDSQ = 6 − 6 = 0 V`
`0 ≥ 2` เป็นเท็จ → **ohmic region, คำตอบแบบ saturation ไม่มีอยู่จริง**

### 2.3 คำถาม–คำตอบ 3 รอบ

**Q1 — J5 ต้องให้ผลลัพธ์อะไร?**

| ตัวเลือก | สาระ |
|---|---|
| A. Fail-closed | ไม่รายงาน Q-point, สถานะ `MODEL_UNSATISFIABLE`, โชว์ `VDS` เทียบ `VDS_sat`, exit code ≠ 0 |
| B. รายงาน candidate + diagnostic flag | โชว์ค่าจาก saturation model แต่ประทับป้ายว่าใช้ไม่ได้ |
| C. เพิ่มการแก้สมการ triode | ได้ Q-point จริง แต่เพิ่มสมการที่สาม + test + เสี่ยงเกิน 180 นาที |

**Decision D1 = A (Fail-closed)** — เหตุผลของนักศึกษา: ตรงกับข้อกำหนดใบงานที่
ไม่ให้รายงาน Q-point เมื่อ `VDS < VGS − VP`, ป้องกันการนำค่าผิดไปใช้ต่อ, และให้
show evidence ขั้นต่ำ (`VDS` เทียบ `VDS_sat`) เพื่อการตรวจสอบ

ผลที่ตามมา: J5 เป็นการ assert *"ไม่มี Q-point + มี warning + ตัวเลข VDS สองค่าครบ"*
และ enum ต้องแยก `MODEL_UNSATISFIABLE` (โมเดลใช้ไม่ได้) ออกจาก `INVALID_INPUT`
(input ผิด) เพราะคนละสาเหตุและคนละข้อความ

**Q2 — `VGS sweep range` ควรเป็น input ไหม?**

| ตัวเลือก | สาระ |
|---|---|
| A. ตัดออก, ฟิกโดเมน `[VP, 0]` | ไม่มีแหล่งความจริงซ้อน, marker อยู่ในกราฟเสมอ, plot ครบปลาย Cutoff และ IDSS |
| B. เก็บเป็น "plot window" (optional) | ได้ zoom แต่เพิ่ม validation branch และ test |
| C. ให้ sweep อิสระ + mask นอกโดเมนเป็น NaN | เสี่ยงที่สุด: เปิดช่องตีความว่าโมเดลใช้ได้นอกย่าน |

**Decision D2 = A** — ตัด `VGS sweep range` ออก, พล็อตฟิก `[VP, 0]` เสมอ,
`n_points = 201` เป็น display option (default 201) เพื่อลดความซับซ้อนของ input
validation และให้กราฟเห็นทั้งจุด Cutoff, จุด IDSS และตำแหน่ง Q-point บนเส้นโค้ง

**Q3 — วิธีแก้ Q-point และกฎคัดราก?**

คุณสมบัติที่ reviewer ตรวจให้: `Δ = 4·IDSS·a + 1 > 0` เสมอ (`a = RS/|VP|`)
→ มีรากจริง 2 รากตลอด และรากใหญ่ผิดฟิสิกส์ในย่านที่สนใจ

| ตัวเลือก | สาระ |
|---|---|
| A. Analytic quadratic | ปิดรูป, deterministic, AC เขียนค่าคาดหวังตรง ๆ ได้ |
| B. Bisection อย่างเดียว | ต้องนิยาม bracket/tolerance, AC ทุกข้อต้องมี tolerance, ยังต้อง special-case `RS = 0` |
| C. Analytic เป็น primary + Bisection เป็น independent cross-check ใน `validation.md` | ได้หลักฐานยืนยันสองวิธี + ตรงกับ rubric "Evidence-based Verification" |

**Decision D3 = C** — production path ใช้ analytic quadratic + กฎคัดราก
`0 ≤ ID ≤ min(IDSS, |VP|/RS)` ส่วน bisection ใช้เป็น independent cross-check
ใน `docs/validation.md` เท่านั้น (tolerance `1e-6 mA`, ไม่เข้า production path)

### 2.4 สิ่งที่ reviewer เสนอแต่ถูกเลื่อน/ปฏิเสธ (เก็บไว้เป็นร่องรอยการตัดสินใจ)

- การแก้สมการ triode เพื่อหา Q-point จริงในย่าน ohmic → **ปฏิเสธ** (scope creep,
  เสี่ยงเกินเวลา 180 นาที) บันทึกเป็น future work
- การเพิ่ม plot window / zoom → **เลื่อน** ไปเวอร์ชันถัดไป (ทำได้โดยไม่รื้อ architecture)
- การใส่ tolerance ใน AC ทางคณิตศาสตร์ → **ไม่ใส่** เพราะ analytic ให้ค่าปิดรูป
  tolerance ใช้เฉพาะจุดที่แสดงผล/ปัดเศษ และเฉพาะ bisection cross-check

---

## ส่วนที่ 3 — สถานะการอนุมัติ

- D1 Fail-closed: **อนุมัติ**
- D2 ฟิกโดเมน `[VP, 0]`, `n_points` optional: **อนุมัติ**
- D3 Analytic + bisection cross-check: **อนุมัติ**

**Design reviewed and approved by me (student owner) — 14 Dec 2026**

ข้อกำหนดฉบับเต็มที่อนุมัติแล้วอยู่ใน [`design.md`](./design.md)
