import type { WorkMode } from './types';

export interface StageInfo {
  code: string;
  name: string;
  nameTh: string;
  desc: string;
}

export interface RiskCodeInfo {
  code: string;
  process: 'Prescribing' | 'Transcribing' | 'Pre-dispensing';
  group: 'A' | 'B' | 'E';
  nameTh: string;
  desc: string;
}

export const DETECTED_STAGES_DICT: Record<string, StageInfo> = {
  DS01: { code: 'DS01', name: 'Pharmacist order review', nameTh: 'เภสัชกรทบทวนคำสั่งยา', desc: 'ตรวจพบความคลาดเคลื่อนขณะตรวจสอบความถูกต้องของคำสั่งใช้ยา/ใบสั่งแพทย์' },
  DS02: { code: 'DS02', name: 'Data entry / label check', nameTh: 'ตรวจการคีย์/ฉลาก', desc: 'ตรวจพบขณะคีย์ข้อมูลเข้าระบบหรือตรวจสอบสติ๊กเกอร์/ฉลากยาก่อนจัดยา' },
  DS03: { code: 'DS03', name: 'During picking / preparation', nameTh: 'ระหว่างหยิบ/จัด/เตรียมยา', desc: 'ตรวจพบระหว่างเจ้าหน้าที่หยิบยาจากชั้นหรือผสมเตรียมยา' },
  DS04: { code: 'DS04', name: 'Pharmacist final check', nameTh: 'เภสัชกรตรวจสอบยาขั้นสุดท้าย', desc: 'ตรวจพบขณะเภสัชกรตรวจสอบยาในตะกร้าเทียบกับใบสั่งยาก่อนส่งมอบ/จ่ายให้ผู้ป่วย' },
  DS05: { code: 'DS05', name: 'Before sending to ward', nameTh: 'ก่อนส่งยาให้หอผู้ป่วย', desc: 'ตรวจพบขณะตรวจสอบยาก่อนนำส่งหรือนำส่งขึ้นหอผู้ป่วย (IPD)' },
  DS06: { code: 'DS06', name: 'Ward check before patient', nameTh: 'หอผู้ป่วยตรวจพบก่อนถึงผู้ป่วย', desc: 'พยาบาลหรือเจ้าหน้าที่บนวอร์ดตรวจพบก่อนที่จะบริหารยาให้ผู้ป่วย' },
  DS99: { code: 'DS99', name: 'Other before reaching patient', nameTh: 'อื่น ๆ ก่อนถึงผู้ป่วย', desc: 'ตรวจพบในขั้นตอนอื่น ๆ โดยยาสามารถสกัดกั้นได้ก่อนถึงตัวผู้ป่วย' },
};

export const RISK_CODES_DICT: Record<string, RiskCodeInfo> = {
  B29: { code: 'B29', process: 'Pre-dispensing', group: 'B', nameTh: 'คนจัดยาหยิบผิดจำนวน/ปริมาณ', desc: 'จัดจำนวนเม็ด/ขวด/แผง ขาดหรือเกิน ไม่ตรงกับจำนวนที่ระบุในฉลากยา' },
  B28: { code: 'B28', process: 'Pre-dispensing', group: 'B', nameTh: 'คนจัดยาหยิบผิดความแรง', desc: 'หยิบยาที่มีความแรงไม่ตรงตามฉลาก (เช่น ฉลาก 5 mg แต่หยิบ 10 mg)' },
  B26: { code: 'B26', process: 'Pre-dispensing', group: 'B', nameTh: 'คนจัดยาหยิบผิดชนิดยา', desc: 'หยิบยาผิดตัว หรือยาที่มีชื่อ/ลักษณะคล้ายกัน (LASA)' },
  B30: { code: 'B30', process: 'Pre-dispensing', group: 'B', nameTh: 'ยาตกหล่น/จัดไม่ครบรายการ', desc: 'ใบสั่งยามีหลายรายการ แต่จัดยามาไม่ครบ ตกหล่นบางรายการ' },
  B31: { code: 'B31', process: 'Pre-dispensing', group: 'B', nameTh: 'ยาเกินรายการ/ไม่ได้สั่ง', desc: 'มีรายการยาเกินมาในตะกร้าที่แพทย์ไม่ได้สั่ง' },
  B06: { code: 'B06', process: 'Pre-dispensing', group: 'B', nameTh: 'ห้องยาคีย์วิธีใช้/ฉลากยาผิด', desc: 'พิมพ์วิธีใช้ยา (SIG) หรือเวลาบริหารยาบนฉลากผิดจากคำสั่งแพทย์' },
  B03: { code: 'B03', process: 'Pre-dispensing', group: 'B', nameTh: 'ห้องยาคีย์ผิดชนิดยา', desc: 'เจ้าหน้าที่ห้องยาคีย์เลือกชนิดยาเข้าระบบผิดรายการ' },
  B08: { code: 'B08', process: 'Pre-dispensing', group: 'B', nameTh: 'ห้องยาคีย์ผิดจำนวน', desc: 'เจ้าหน้าที่ห้องยาคีย์จำนวนยาผิดจากที่แพทย์สั่ง' },
  B09: { code: 'B09', process: 'Pre-dispensing', group: 'B', nameTh: 'ห้องยาคีย์ผิดระยะเวลา/ช่วงวันนัด', desc: 'คีย์จำนวนวันไม่ครอบคลุมถึงวันนัด หรือเกินช่วงเวลา' },
  B16: { code: 'B16', process: 'Pre-dispensing', group: 'B', nameTh: 'ห้องยาคีย์ผิดความแรง', desc: 'คีย์ความแรงยาผิดจากคำสั่งแพทย์' },
  B18: { code: 'B18', process: 'Pre-dispensing', group: 'B', nameTh: 'ห้องยาคีย์ยาตกหล่น', desc: 'คีย์รายการยาไม่ครบตามคำสั่งแพทย์' },
  B21: { code: 'B21', process: 'Pre-dispensing', group: 'B', nameTh: 'ผิดประเภทคำสั่งยา (Continue/One Day)', desc: 'รับคำสั่งแพทย์ผิดประเภท เช่น สั่ง One Day แต่คีย์เป็น Continue' },
  B22: { code: 'B22', process: 'Pre-dispensing', group: 'B', nameTh: 'ตกหล่นคำสั่งยา STAT/ด่วน', desc: 'มีคำสั่งยาด่วนแต่ห้องยาไม่ได้รับคำสั่ง หรือตกหล่นไม่ได้จัดส่งทันที' },
  B23: { code: 'B23', process: 'Pre-dispensing', group: 'B', nameTh: 'ไม่หยุดยาตามคำสั่ง (ยังไม่ off ยา)', desc: 'แพทย์สั่ง off ยาแล้ว แต่ในระบบ Drug Profile ยังไม่ได้กดยกเลิก' },
  B25: { code: 'B25', process: 'Pre-dispensing', group: 'B', nameTh: 'จัดยาผิดผู้ป่วย (ทั้งชุด)', desc: 'จัดยาผิดคนไข้ หรือสลับตะกร้ายาระหว่างคนไข้' },
  B32: { code: 'B32', process: 'Pre-dispensing', group: 'B', nameTh: 'ยาหมดอายุ/เสื่อมสภาพ', desc: 'หยิบยาที่หมดอายุหรือมีลักษณะเสื่อมสภาพมาจัด' },
  B34: { code: 'B34', process: 'Pre-dispensing', group: 'B', nameTh: 'จัดยาปนผู้ป่วยอื่น (บางรายการ)', desc: 'มียาของคนไข้อื่นปนเข้ามาในซอง/ตะกร้าบางรายการ' },
  B35: { code: 'B35', process: 'Pre-dispensing', group: 'B', nameTh: 'บรรจุภัณฑ์/การป้องกันยาไม่เหมาะสม', desc: 'ยาที่ต้องป้องกันแสงไม่ได้ใส่ซองสีชา หรือบรรจุภัณฑ์ฉีกขาด' },
  A01: { code: 'A01', process: 'Prescribing', group: 'A', nameTh: 'ความคลาดเคลื่อนเกี่ยวกับประวัติแพ้ยา', desc: 'แพทย์สั่งยาที่ผู้ป่วยมีประวัติเคยแพ้ หรือแพ้ข้ามกลุ่ม' },
  A05: { code: 'A05', process: 'Prescribing', group: 'A', nameTh: 'แพทย์สั่งผิดความแรง', desc: 'สั่งความแรงยาไม่ตรงกับขนาดการรักษาหรือยาเดิมของผู้ป่วย' },
  A07: { code: 'A07', process: 'Prescribing', group: 'A', nameTh: 'แพทย์สั่งผิดขนาดยา (Dose)', desc: 'สั่งขนาดรับประทานต่อครั้ง (เช่น เม็ดต่อครั้ง) สูงหรือต่ำเกินไป' },
  A08: { code: 'A08', process: 'Prescribing', group: 'A', nameTh: 'ปฏิกิริยาระหว่างยา (Drug Interaction)', desc: 'แพทย์สั่งยาที่มีอันตรกิริยาตีกันที่ควรหลีกเลี่ยง' },
  A10: { code: 'A10', process: 'Prescribing', group: 'A', nameTh: 'แพทย์สั่งผิดจำนวน/ไม่พอวันนัด', desc: 'คำนวณจำนวนยารวมไม่ตรงกับระยะเวลาจนถึงวันนัดถัดไป' },
  A11: { code: 'A11', process: 'Prescribing', group: 'A', nameTh: 'แพทย์สั่งยาซ้ำ/ซ้ำซ้อน (Duplicate)', desc: 'มีรายการยาซ้ำกันในใบสั่งยาเดียวกัน หรือซ้ำกับกลุ่มยาเดิม' },
  A15: { code: 'A15', process: 'Prescribing', group: 'A', nameTh: 'คำสั่งยาไม่ครบ/ไม่ชัดเจน', desc: 'ไม่ได้ระบุวิธีใช้ หรือระบุไม่ชัดเจน ไม่ครบถ้วน' },
  A16: { code: 'A16', process: 'Prescribing', group: 'A', nameTh: 'ยาตกหล่น/แพทย์ลืมสั่ง', desc: 'ลืมสั่งยาประจำตัวของผู้ป่วย หรือสั่งไม่ครบรายการ' },
  A17: { code: 'A17', process: 'Prescribing', group: 'A', nameTh: 'ผิด visit (Remed ผิด)', desc: 'ดึงข้อมูลยาเดิมมาจาก visit เก่าที่ไม่ได้ปรับปรุงล่าสุด' },
  E05: { code: 'E05', process: 'Transcribing', group: 'E', nameTh: 'ปัญหาการสแกน/ภาพเอกสารไม่ชัด', desc: 'ภาพสแกนใบสั่งยาไม่ชัดเจน อ่านลายมือหรือคำสั่งไม่ได้' },
  E06: { code: 'E06', process: 'Transcribing', group: 'E', nameTh: 'ฉลากระบุตัวผู้ป่วยผิด/ติดสติ๊กเกอร์ผิดคน', desc: 'ติดสติ๊กเกอร์ชื่อผู้ป่วยผิดคนบนใบสั่งยาหรือซองยา' },
  E08: { code: 'E08', process: 'Transcribing', group: 'E', nameTh: 'ถ่ายทอด/รับคำสั่งคลาดเคลื่อน', desc: 'รับคำสั่งหรือคัดลอกคำสั่งยาคลาดเคลื่อน' },
  E11: { code: 'E11', process: 'Transcribing', group: 'E', nameTh: 'ตกหล่นคำสั่ง STAT (ไม่ติดป้ายด่วน)', desc: 'วอร์ดไม่ได้ติดป้าย STAT หรือไม่ได้แจ้งเตือนห้องยา' },
};

export interface QuickPreset {
  label: string;
  text: string;
  code: string;
}

export const QUICK_PRESETS: Record<WorkMode, QuickPreset[]> = {
  OPD: [
    { label: 'จัดผิดจำนวน (B29)', text: 'คนจัดยาหยิบ Amlodipine มา 30 เม็ด แต่ต้อง 60 เม็ด เภสัชเช็คเจอ', code: 'B29' },
    { label: 'หยิบผิดความแรง (B28)', text: 'คนจัดหยิบ Propranolol 40 mg แทน 10 mg เภสัชเช็คเจอ', code: 'B28' },
    { label: 'หยิบผิดชนิด/LASA (B26)', text: 'คนจัดหยิบ Manidipine แทน Amlodipine เภสัชเช็คเจอก่อนจ่าย', code: 'B26' },
    { label: 'แพทย์สั่งซ้ำ (A11)', text: 'แพทย์สั่ง Losartan ซ้ำสองรายการ เภสัชทบทวนเจอ', code: 'A11' },
    { label: 'คีย์ฉลากผิด (B06)', text: 'ห้องยาคีย์วิธีใช้ Metformin ผิดจากหลังอาหารเป็นก่อนอาหาร ตรวจเจอตอนเช็คฉลาก', code: 'B06' },
  ],
  IPD: [
    { label: 'ตกหล่น STAT (B22)', text: 'ตกหล่นคำสั่ง STAT Meropenem เภสัชตรวจเจอก่อนส่งวอร์ด', code: 'B22' },
    { label: 'ไม่หยุดยา off (B23)', text: 'แพทย์สั่ง off Enoxaparin แล้วแต่ห้องยายังไม่หยุดยา เภสัชทบทวนเจอ', code: 'B23' },
    { label: 'จัดยาปนวอร์ด (B34)', text: 'จัดยาปนคนไข้อื่นมาในถุงยา วอร์ดตรวจเจอก่อนให้คนไข้', code: 'B34' },
    { label: 'สั่งยาแพ้ (A01)', text: 'ผู้ป่วยแพ้ Cephalosporin แต่แพทย์สั่ง Ceftriaxone เภสัชทบทวนเจอ', code: 'A01' },
    { label: 'ผิดประเภทคำสั่ง (B21)', text: 'แพทย์สั่ง One day แต่คีย์เป็น Continue เภสัชทบทวนเจอ', code: 'B21' },
  ],
};
