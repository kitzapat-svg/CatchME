-- CatchME — Medication Error Cat B Quick Reporter
-- D1 (SQLite) Initial Schema & Master Seed Data

PRAGMA foreign_keys = ON;

-- 1. ME_Log (Category B Medication Error Events)
CREATE TABLE IF NOT EXISTS me_log (
  record_id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'OPD',
  reporter_alias TEXT NOT NULL DEFAULT 'Anon',
  device_session_id TEXT NOT NULL DEFAULT '',
  raw_transcript TEXT NOT NULL DEFAULT '',
  normalized_transcript TEXT NOT NULL DEFAULT '',
  parser_version TEXT NOT NULL DEFAULT '1.0.0',
  parser_confidence TEXT NOT NULL DEFAULT 'High',
  needed_clarification INTEGER NOT NULL DEFAULT 0,
  clarification_id TEXT NOT NULL DEFAULT '',
  process TEXT NOT NULL DEFAULT '',
  process_stage_code TEXT NOT NULL DEFAULT '',
  standard_error_code TEXT NOT NULL DEFAULT '',
  error_type_th TEXT NOT NULL DEFAULT '',
  legacy_code TEXT NOT NULL DEFAULT '',
  legacy_event TEXT NOT NULL DEFAULT '',
  detected_stage_code TEXT NOT NULL DEFAULT '',
  drug_name TEXT NOT NULL DEFAULT '',
  strength TEXT NOT NULL DEFAULT '',
  actual_value TEXT NOT NULL DEFAULT '',
  expected_value TEXT NOT NULL DEFAULT '',
  hn TEXT NOT NULL DEFAULT '',
  an TEXT NOT NULL DEFAULT '',
  ward_clinic TEXT NOT NULL DEFAULT '',
  severity TEXT NOT NULL DEFAULT 'B',
  patient_reached TEXT NOT NULL DEFAULT 'No',
  status TEXT NOT NULL DEFAULT 'Confirmed',
  confirmed_at TEXT NOT NULL DEFAULT '',
  review_required INTEGER NOT NULL DEFAULT 0,
  reviewed_at TEXT NOT NULL DEFAULT '',
  reviewed_by TEXT NOT NULL DEFAULT '',
  is_lasa INTEGER NOT NULL DEFAULT 0,
  lasa_type TEXT NOT NULL DEFAULT '',
  lasa_prescribed_drug TEXT NOT NULL DEFAULT '',
  lasa_dispensed_drug TEXT NOT NULL DEFAULT '',
  lasa_pair_key TEXT NOT NULL DEFAULT '',
  trade_name TEXT NOT NULL DEFAULT '',
  is_had INTEGER NOT NULL DEFAULT 0,
  had_category TEXT NOT NULL DEFAULT '',
  had_drug TEXT NOT NULL DEFAULT '',
  void_reason TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_me_log_device_created ON me_log (device_session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_me_log_created_mode ON me_log (created_at DESC, mode);
CREATE INDEX IF NOT EXISTS idx_me_log_lasa_had ON me_log (is_lasa, is_had, status);

-- 2. App_Settings (Key-Value Runtime Settings)
CREATE TABLE IF NOT EXISTS app_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

-- 3. Audit_Log (Immutable Audit Trail)
CREATE TABLE IF NOT EXISTS audit_log (
  audit_id TEXT PRIMARY KEY,
  timestamp TEXT NOT NULL,
  record_id TEXT NOT NULL,
  reporter_alias TEXT NOT NULL DEFAULT '',
  device_session_id TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  field_name TEXT NOT NULL DEFAULT '',
  old_value TEXT NOT NULL DEFAULT '',
  new_value TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'QuickReporter'
);

CREATE INDEX IF NOT EXISTS idx_audit_log_record ON audit_log (record_id, timestamp DESC);

-- 4. Drug_Master
CREATE TABLE IF NOT EXISTS drug_master (
  drug_id TEXT PRIMARY KEY,
  standard_name TEXT NOT NULL,
  strength TEXT NOT NULL DEFAULT '',
  dosage_form TEXT NOT NULL DEFAULT '',
  aliases TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  high_alert INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT ''
);

-- 5. LASA_Master (Look-Alike Sound-Alike Drug Pairs)
CREATE TABLE IF NOT EXISTS lasa_master (
  pair_id TEXT PRIMARY KEY,
  drug_1 TEXT NOT NULL,
  drug_2 TEXT NOT NULL,
  lasa_type TEXT NOT NULL DEFAULT 'Look-alike',
  scope TEXT NOT NULL DEFAULT 'OPD',
  risk_level TEXT NOT NULL DEFAULT 'Standard',
  tallman_1 TEXT NOT NULL DEFAULT '',
  tallman_2 TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT ''
);

-- 6. HAD_Master (High Alert Drugs — 29 Items Sawankhalok Hospital Standard)
CREATE TABLE IF NOT EXISTS had_master (
  had_id TEXT PRIMARY KEY,
  generic_name TEXT NOT NULL,
  trade_names TEXT NOT NULL DEFAULT '',
  dosage_form TEXT NOT NULL DEFAULT '',
  strengths TEXT NOT NULL DEFAULT '',
  category_no INTEGER NOT NULL DEFAULT 1,
  category_name TEXT NOT NULL DEFAULT '',
  alert_message TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT ''
);

-- 7. ME_Review (Pharmacist Medication Safety Review)
CREATE TABLE IF NOT EXISTS me_review (
  review_id TEXT PRIMARY KEY,
  record_id TEXT NOT NULL,
  reviewed_at TEXT NOT NULL,
  reviewed_by TEXT NOT NULL DEFAULT '',
  lasa INTEGER NOT NULL DEFAULT 0,
  lasa_pair TEXT NOT NULL DEFAULT '',
  had INTEGER NOT NULL DEFAULT 0,
  had_drug TEXT NOT NULL DEFAULT '',
  contributing_factors TEXT NOT NULL DEFAULT '',
  root_cause_note TEXT NOT NULL DEFAULT '',
  immediate_action TEXT NOT NULL DEFAULT '',
  corrective_action TEXT NOT NULL DEFAULT '',
  follow_up_required INTEGER NOT NULL DEFAULT 0,
  follow_up_due TEXT NOT NULL DEFAULT '',
  review_status TEXT NOT NULL DEFAULT 'Completed',
  review_note TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_me_review_record ON me_review (record_id, reviewed_at DESC);

-- =============================================================================
-- Default App Settings (Idempotent)
-- =============================================================================
INSERT OR IGNORE INTO app_settings (setting_key, setting_value, description, updated_at) VALUES
  ('app_name', 'CatchME', 'CatchME Quick Reporter', datetime('now')),
  ('app_version', '1.0.0-cf', 'Database schema and app version', datetime('now')),
  ('allow_mode_switch', 'true', 'Allows users to toggle between OPD and IPD', datetime('now')),
  ('cat_b_strict_mode', 'true', 'Enforces strict Category B Near-Miss validation', datetime('now')),
  ('retention_days', '365', 'Data retention policy in days', datetime('now')),
  ('admin_pin', '8888', 'Admin & Analytics 4-digit PIN protection', datetime('now')),
  ('alert_enabled', 'false', 'Real-time Telegram safety alerts enabled', datetime('now')),
  ('alert_had_only', 'true', 'Trigger alerts only for High Alert Drugs (HAD)', datetime('now')),
  ('telegram_bot_token', '', 'Telegram Bot Token from @BotFather', datetime('now')),
  ('telegram_chat_id', '', 'Telegram Group or Channel Chat ID', datetime('now')),
  ('gemini_api_key', '', 'Google Gemini API Key for intelligent fallback parsing', datetime('now')),
  ('gemini_model', 'gemini-2.5-flash', 'Gemini AI Model identifier (e.g. gemini-2.5-flash)', datetime('now')),
  ('gemini_enabled', 'true', 'Enable Gemini AI for smart parsing and fallback', datetime('now'));

-- =============================================================================
-- Default Hospital LASA Master Pairs (15 Items)
-- =============================================================================
INSERT OR IGNORE INTO lasa_master (pair_id, drug_1, drug_2, lasa_type, scope, risk_level, tallman_1, tallman_2, notes, active, updated_at) VALUES
  ('LASA-OPD-01', 'propranolol 10 mg', 'propranolol 40 mg', 'Look-alike', 'OPD', 'Standard', 'propranolol 10 mg', 'propranolol 40 mg', 'เม็ดยาและแผงต่างความแรง (อันดับ 1 OPD 13 เหตุการณ์)', 1, datetime('now')),
  ('LASA-OPD-02', 'amlodipine 5 mg', 'manidipine 20 mg', 'Sound-alike', 'OPD', 'Standard', 'amLODIPine 5 mg', 'maniDIPine 20 mg', 'ชื่อลงท้าย -dipine คล้ายกัน (อันดับ 2 OPD 11 เหตุการณ์)', 1, datetime('now')),
  ('LASA-OPD-03', 'urea cream', 'urea + 0.02% ta cream', 'Look-alike', 'OPD', 'Standard', 'Urea cream', 'Urea + 0.02% TA cream', 'หลอดยาทาบรรจุภัณฑ์ภายนอกคล้ายกัน (อันดับ 3 OPD 9 เหตุการณ์)', 1, datetime('now')),
  ('LASA-OPD-04', 'risperidone 1 mg', 'risperidone 2 mg', 'Look-alike', 'OPD', 'High Alert Drug', 'risperidone 1 mg', 'risperidone 2 mg', 'ยาจิตเวชต่างความแรง (อันดับ 4 OPD 8 เหตุการณ์)', 1, datetime('now')),
  ('LASA-OPD-05', 'seretide evohaler 25/250', 'seretide evohaler 25/50', 'Look-alike', 'OPD', 'Standard', 'Seretide 25/250', 'Seretide 25/50', 'กระบอกยาพ่นสูดรูปร่างเหมือนกัน (อันดับ 5 OPD 8 เหตุการณ์)', 1, datetime('now')),
  ('LASA-OPD-06', '0.02% ta cream', '0.1% ta cream', 'Look-alike', 'OPD', 'Standard', '0.02% TA cream', '0.1% TA cream', 'หลอดยาสเตียรอยด์ต่างความเข้มข้น (อันดับ 6 OPD 6 เหตุการณ์)', 1, datetime('now')),
  ('LASA-OPD-07', 'diazepam 5 mg', 'diazepam 2 mg', 'Look-alike', 'OPD', 'High Alert Drug', 'diazepam 5 mg', 'diazepam 2 mg', 'ยานอนหลับต่างความแรง (อันดับ 7 OPD 6 เหตุการณ์)', 1, datetime('now')),
  ('LASA-OPD-08', 'ferrous sulfate 200 mg', 'furosemide 40 mg', 'Sound-alike', 'OPD', 'Standard', 'FERROUS sulfate', 'furosemide', 'ชื่อขึ้นต้นและออกเสียงคล้ายกัน เฟอร์รัส vs ฟูโรซีไมด์ (อันดับ 8 OPD 6 เหตุการณ์)', 1, datetime('now')),
  ('LASA-OPD-09', 'ibuprofen 200 mg', 'ibuprofen 400 mg', 'Look-alike', 'OPD', 'Standard', 'ibuprofen 200 mg', 'ibuprofen 400 mg', 'ยาแก้ปวดต่างความแรง (อันดับ 9 OPD 6 เหตุการณ์)', 1, datetime('now')),
  ('LASA-OPD-10', 'simvastatin 10 mg', 'simvastatin 20 mg', 'Look-alike', 'OPD', 'Standard', 'simvastatin 10 mg', 'simvastatin 20 mg', 'ยาลดไขมันต่างความแรง (อันดับ 10 OPD 6 เหตุการณ์)', 1, datetime('now')),
  ('LASA-IPD-01', 'ceftriaxone', 'ceftazidime', 'Both', 'IPD', 'Standard', 'cefTRIAXone', 'cefTAZidime', 'ผงยาฉีด 1g vial รูปลักษณ์และชื่อพ้อง (ห้องยาใน)', 1, datetime('now')),
  ('LASA-IPD-02', 'norepinephrine', 'amiodarone', 'Look-alike', 'IPD', 'High Alert Drug', 'norEPINephrine', 'amiodarone', 'แอมพูลขนาดใกล้เคียงกัน ยา HAD ห้องยาใน', 1, datetime('now')),
  ('LASA-IPD-03', 'aminophylline', 'amiodarone', 'Sound-alike', 'IPD', 'High Alert Drug', 'aminoPHYLLine', 'amiodarone', 'ชื่อพ้องเสียงคล้าย ยา HAD ห้องยาใน', 1, datetime('now')),
  ('LASA-IPD-04', 'phenytoin 100 mg', 'phenytoin 50 mg', 'Look-alike', 'IPD', 'High Alert Drug', 'phenytoin 100 mg', 'phenytoin 50 mg', 'แคปซูลต่างความแรง HAD ห้องยาใน', 1, datetime('now')),
  ('LASA-IPD-05', 'azathioprine', 'azithromycin', 'Sound-alike', 'IPD', 'High Alert Drug', 'azaTHIOprine', 'aziTHROmycin', 'ชื่อพ้องเสียงคล้าย ยากดภูมิ vs ยาฆ่าเชื้อ ห้องยาใน', 1, datetime('now'));

-- =============================================================================
-- Default Sawankhalok Hospital High Alert Drugs (29 Items)
-- =============================================================================
INSERT OR IGNORE INTO had_master (had_id, generic_name, trade_names, dosage_form, strengths, category_no, category_name, alert_message, active, updated_at) VALUES
  ('HAD-01', 'adrenaline', 'Adrenaline', 'injection', '1 mg/ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ระวังหัวใจเต้นผิดจังหวะ / ความดันโลหิตสูงวิกฤต', 1, datetime('now')),
  ('HAD-02', 'norepinephrine', 'Levophed', 'injection', '4 mg/4ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ห้าม IV push เด็ดขาด ต้องให้ผ่าน Infusion pump และระวัง Extravasation', 1, datetime('now')),
  ('HAD-03', 'dobutamine', 'Dobutrex', 'injection', '250 mg/5ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ติดตาม HR, BP, ECG อย่างใกล้ชิด', 1, datetime('now')),
  ('HAD-04', 'dopamine', 'Inotropin', 'injection', '250 mg/10ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ควบคุมผ่าน Infusion pump ระวัง Extravasation', 1, datetime('now')),
  ('HAD-05', 'digoxin', 'Lanoxin', 'injection', '0.25 mg/ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ช่วงการรักษาแคบ ตรวจสอบ HR และระดับ K+ ก่อนให้ยา', 1, datetime('now')),
  ('HAD-06', 'nicardipine', 'Cardene', 'injection', '10 mg/10ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ระวังความดันโลหิตตกอย่างรวดเร็ว ตรวจวัด BP ทุก 5-15 นาที', 1, datetime('now')),
  ('HAD-07', 'nitroglycerine', 'NTG', 'injection', '50 mg/10ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ใช้สายให้ยา Non-PVC ติดตาม BP อย่างสม่ำเสมอ', 1, datetime('now')),
  ('HAD-08', 'adenosine', 'Adenocor', 'injection', '6 mg/2ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'Rapid IV push ตามด้วย NSS flush ทันที ติดตาม ECG', 1, datetime('now')),
  ('HAD-09', 'amiodarone', 'Cordarone', 'injection', '150 mg/3ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ผสมใน D5W เท่านั้น ห้ามผสม NSS ติดตาม BP และ ECG', 1, datetime('now')),
  ('HAD-10', 'cisatracurium', 'Nimbex', 'injection', '10 mg/5ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ยาหย่อนกล้ามเนื้อ ต้องมั่นใจว่าผู้ป่วยใส่ท่อช่วยหายใจแล้วเท่านั้น', 1, datetime('now')),
  ('HAD-11', 'oxytocin', 'Syntocinon', 'injection', '10 unit/ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ควบคุมผ่าน Infusion pump ระวัง Uterine rupture / Fetal distress', 1, datetime('now')),
  ('HAD-12', 'terbutaline', 'Bricanyl', 'injection', '0.5 mg/ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ระวัง Tachycardia, Tremor, Hypokalemia', 1, datetime('now')),
  ('HAD-13', 'apixaban', 'Eliquis', 'tablet', '5 mg', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ยากลุ่ม NOAC ระวังภาวะเลือดออกผิดปกติ และปรับขนาดยาตามไต/อายุ/น้ำหนัก', 1, datetime('now')),
  ('HAD-14', 'enoxaparin', 'Clexane', 'injection', '60 mg/0.6ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ฉีด Subcut บริเวณหน้าท้อง ห้ามไล่ฟองอากาศในเข็มสำเร็จรูป', 1, datetime('now')),
  ('HAD-15', 'heparin', 'Unfractionated Heparin', 'injection', '25000 IU/5ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ติดตาม aPTT สม่ำเสมอ ระวังภาวะเลือดออกและ HIT', 1, datetime('now')),
  ('HAD-16', 'streptokinase', 'Streptase', 'injection', '1.5 mIU/Vial', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ยาสลายลิ่มเลือด ระวัง Major bleeding และ Allergic reaction', 1, datetime('now')),
  ('HAD-17', 'warfarin', 'Coumadin, Orfarin', 'tablet', '1 mg, 3 mg', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ติดตามค่า INR สม่ำเสมอ ระวัง Drug Interaction สูง', 1, datetime('now')),
  ('HAD-18', '3% sodium chloride', '3% NaCl', 'sterile solution', '500 ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'โซเดียมเข้มข้นสูง ระวัง Hypernatremia / ODS ให้ผ่าน Infusion pump', 1, datetime('now')),
  ('HAD-19', '10% calcium gluconate', 'Calcium gluconate', 'injection', '1 g/10ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ห้ามฉีดเร็ว อาจเกิด Cardiac arrest หรือ Extravasation necrosis', 1, datetime('now')),
  ('HAD-20', 'magnesium sulfate', 'MgSO4', 'injection', '1 g/10ml (10%), 1 g/2ml (50%)', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ติดตาม DTR, RR, Urine output ระวัง Mg toxicity', 1, datetime('now')),
  ('HAD-21', 'potassium chloride', 'KCl', 'injection', '20 mEq/10ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ห้าม IV push เด็ดขาด ต้องเจือจางและให้ผ่าน Infusion pump เท่านั้น', 1, datetime('now')),
  ('HAD-22', 'regular insulin', 'Actrapid, Humulin R', 'injection', '1000 IU/10ml', 1, 'ยาที่มีช่วงความปลอดภัยแคบ / รุนแรงสูง', 'ระวัง Hypoglycemia ใช้เข็มฉีด Insulin โดยเฉพาะ', 1, datetime('now')),
  ('HAD-23', 'fentanyl', 'Sublimaze', 'injection', '50 mcg/ml (2ml, 10ml)', 2, 'ยาเสพติดให้โทษประเภทที่ 2', 'กดการหายใจรุนแรง ต้องมี Naloxone พร้อมใช้', 1, datetime('now')),
  ('HAD-24', 'morphine', 'Morphine sulfate', 'injection', '10 mg/ml', 2, 'ยาเสพติดให้โทษประเภทที่ 2', 'ติดตามอัตราการหายใจ (RR < 10/min) และระดับความรู้สึกตัว', 1, datetime('now')),
  ('HAD-25', 'pethidine', 'Demerol', 'injection', '50 mg/ml', 2, 'ยาเสพติดให้โทษประเภทที่ 2', 'ระวังพิษสะสม Norpethidine ชักได้ หลีกเลี่ยงในผู้ป่วยไตบกพร่อง', 1, datetime('now')),
  ('HAD-26', 'midazolam', 'Dormicum', 'injection', '5 mg/ml (1ml, 3ml)', 2, 'วัตถุออกฤทธิ์ต่อจิตประสาทประเภท 2', 'ระวัง Respiratory depression และ Sedation ลึกเกินไป', 1, datetime('now')),
  ('HAD-27', 'ketamine', 'Ketalar', 'injection', '500 mg/10ml', 2, 'วัตถุออกฤทธิ์ต่อจิตประสาทประเภท 2', 'เฝ้าระวังความดันโลหิต ชีพจร และ Hallucination ขณะฟื้นตัว', 1, datetime('now')),
  ('HAD-28', 'allopurinol', 'Zyloric', 'tablet', '100 mg', 3, 'ยาที่เกิดอุบัติการณ์ระดับรุนแรง', 'เสี่ยงแพ้ยารุนแรง SCARs/SJS/TEN ต้องตรวจยีน HLA-B*5801 และปรับตามไต', 1, datetime('now')),
  ('HAD-29', 'phenytoin', 'Dilantin', 'oral, injection', 'oral 50 mg, 100 mg, inj 50mg/ml', 3, 'ยาที่เกิดอุบัติการณ์ระดับรุนแรง', 'ช่วงการรักษาแคบ ระวัง Purple glove syndrome, Arrythmia, Nystagmus, Ataxia', 1, datetime('now'));
