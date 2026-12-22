# วิธีรันโปรเจกต์ (How to Run) — FET Bias & Q-Point Analyzer

**Repository:** https://github.com/siripongsukluang412-creator/jfet-analyzer

ไฟล์นี้รวมวิธีรันทั้ง **Lab 06 Web UI** และ **Lab 05 CLI** โดยไม่แก้ไข `README.md`
ทุกคำสั่งให้รันจากโฟลเดอร์ `jfet-analyzer/` (โฟลเดอร์เดียวกับ `index.html` และ `src/`)

---

## 1) Lab 06 Web UI (Interactive FET Bias & Q-Point Analyzer)

เว็บแอปเป็น static client-side ล้วน — ไม่มี build step, ไม่มี `npm install` และไม่มี dependency เพิ่ม
แต่โหลดสคริปต์เป็น ES module (`<script type="module">`) จึงต้องเปิดผ่าน local web server ไม่ใช่ `file://`

### ขั้นตอน

1. เปิด terminal ที่โฟลเดอร์ `jfet-analyzer/`
2. รัน local server (ต้องมี Python 3):

```powershell
py -m http.server 8000
```

> macOS / Linux ใช้ `python3 -m http.server 8000` ได้

3. เปิดเบราว์เซอร์ไปที่ <http://localhost:8000/>
4. เลือกกรณีตัวอย่าง `EE01`–`EE09` หรือปรับพารามิเตอร์ในหน้าเว็บ — Q-point, แรงดันโหนด, กราฟ และขั้นตอนการคำนวณจะอัปเดตทันที
5. กดปุ่ม **ตรวจสมการ EE01–EE09** เพื่อตรวจสอบทั้ง 9 กรณีเทียบกับตาราง Q-Point ใน `README.md` (หัวข้อ 3)
6. หยุด server ด้วย `Ctrl + C`

### ทางเลือก

- **VS Code:** คลิกขวาที่ `index.html` → **Open with Live Server**
- ใช้ static server อื่นก็ได้ เช่น `npx serve .`

### ไฟล์ที่เกี่ยวข้อง

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | หน้าเว็บแอป (UI หลัก) |
| `css/style.css` | สไตล์ |
| `js/app.js` | ตัวควบคุมหน้าเว็บและ presets `EE01`–`EE09` |
| `js/fet-solver.js` | ตัวแก้สมการ Q-point และตรวจย่าน Saturation |
| `js/charts.js` | กราฟ Transfer Characteristic × Bias Line และ DC Load Line |
| `js/schematic.js` | วงจรไบอัสแบบ Live Schematic |

---

## 2) Lab 05 CLI (N-channel JFET DC Analyzer)

### ความต้องการของระบบ

| รายการ | ค่า |
|---|---|
| Python | 3.10 ขึ้นไป (ทดสอบกับ 3.13.0) |
| Dependency | `matplotlib` เท่านั้น |

```powershell
py -m pip install matplotlib
```

### คำสั่งรัน

**1) พล็อต Transfer Characteristic**

```powershell
py src/jfet_model.py --idss 8 --vp -4
```

ได้กราฟที่ `outputs/transfer_curve.png` (เพิ่ม `--show` ถ้าต้องการเปิดหน้าต่างกราฟแบบ interactive)

**2) หา Self-Bias Q-point (VDD = 15 V → Saturation)**

```powershell
py src/self_bias.py --idss 8 --vp -4 --vdd 15 --rd 2 --rs 1 --cross-check
```

ผลลัพธ์ที่คาดหวัง: `IDQ = 2.000 mA`, `VGSQ = -2.000 V`, `VDSQ = 9.000 V`, `status = SATURATION`

**3) เคสที่โมเดลใช้ไม่ได้ (fail-closed, exit code 3)**

```powershell
py src/self_bias.py --idss 8 --vp -4 --vdd 6 --rd 2 --rs 1
```

ผลลัพธ์ที่คาดหวัง: `status = MODEL_UNSATISFIABLE` และไม่มี Q-point ถูกส่งออก

**4) ตัวอย่างอินพุตผิด (exit code 2)**

```powershell
py src/self_bias.py --vdd 0
py src/jfet_model.py --vp 4
```

### แฟล็กที่ใช้บ่อย

| Flag | หน่วย | Default | ใช้กับ |
|---|---|---|---|
| `--idss` | mA | `8.0` | ทั้งสองโมดูล |
| `--vp` | V | `-4.0` | ทั้งสองโมดูล |
| `--vdd` | V | `15.0` | `self_bias` |
| `--rd` | kOhm | `2.0` | `self_bias` |
| `--rs` | kOhm | `1.0` | `self_bias` |
| `--points` | จุด | `201` | `jfet_model` |
| `--out` | path | `outputs/transfer_curve.png` | `jfet_model` |
| `--show` | flag | ปิด | `jfet_model` |
| `--cross-check` | flag | ปิด | `self_bias` |

รายละเอียดเพิ่มเติมของ CLI, ตารางผลการตรวจสอบ J1–J6 และ design decisions อยู่ใน `README.md`
