import { describe, expect, it } from 'vitest';
import { detectHadInfo, detectLasaInfo, parseMedicationError } from '../shared/parser';

describe('CatchME Shared ESM Parser Regression Suite', () => {
  it('parses OPD picking wrong quantity (B29)', () => {
    const res = parseMedicationError('คนจัด amlodipine มา 30 เม็ด แต่ต้อง 60 เภสัชเช็คเจอ', 'OPD');
    expect(res.catBEligible).toBe(true);
    expect(res.patientReached).toBe('No');
    expect(res.process).toBe('Pre-dispensing');
    expect(res.legacyCode).toBe('B29');
    expect(res.detectedStage).toBe('DS04');
  });

  it('parses IPD STAT omission (B22)', () => {
    const res = parseMedicationError('ตกหล่นคำสั่ง STAT Meropenem เภสัชตรวจเจอก่อนส่งวอร์ด', 'IPD');
    expect(res.catBEligible).toBe(true);
    expect(res.legacyCode).toBe('B22');
  });

  it('parses IPD allergy prescribing error (A01)', () => {
    const res = parseMedicationError('ผู้ป่วยแพ้ Cephalosporin แต่แพทย์สั่ง Ceftriaxone เภสัชทบทวนเจอ', 'IPD');
    expect(res.catBEligible).toBe(true);
    expect(res.process).toBe('Prescribing');
    expect(res.legacyCode).toBe('A01');
  });

  it('triggers Category B Hard Stop when medication reached patient', () => {
    const res = parseMedicationError('คนจัดหยิบยาผิดและคนไข้กินไปแล้ว', 'OPD');
    expect(res.catBEligible).toBe(false);
    expect(res.patientReached).toBe('Yes');
  });

  it('detects Sawankhalok Hospital High Alert Drugs (HAD)', () => {
    const warfarin = detectHadInfo('แพทย์สั่ง Warfarin ผิดขนาด') as { isHad: boolean; hadDrug?: string };
    expect(warfarin.isHad).toBe(true);
    const kcl = detectHadInfo('จัด Potassium chloride ผิดความแรง') as { isHad: boolean };
    expect(kcl.isHad).toBe(true);
  });

  it('detects Hospital LASA pairs', () => {
    const lasa = detectLasaInfo('คนจัดหยิบ manidipine แทน amlodipine') as { isLasa: boolean; lasaPairKey?: string };
    expect(lasa.isLasa).toBe(true);
    expect(lasa.lasaPairKey).toBe('amlodipine_manidipine');
  });
});
