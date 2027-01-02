import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_LEAVE_AND_LICENSE,
  buildAgreementModel,
  computeAgreementReadiness,
  computeEndDate,
  createBlankAgreementDraft,
  formatIsoToLongDate,
  formatIsoToSlashDate,
  formatLegalRupees,
  formatRupeesWithWords,
  getPronouns,
  numberToIndianWords,
  sanitizeAgreementFilename,
} from './leaveAndLicense.ts';

describe('numberToIndianWords', () => {
  it('converts sample PDF amounts accurately', () => {
    assert.equal(numberToIndianWords(0), 'Zero');
    assert.equal(numberToIndianWords(12500), 'Twelve Thousand Five Hundred');
    assert.equal(numberToIndianWords(30000), 'Thirty Thousand');
  });

  it('handles Indian Lakh and Crore denominations properly', () => {
    assert.equal(numberToIndianWords(100000), 'One Lakh');
    assert.equal(numberToIndianWords(150500), 'One Lakh Fifty Thousand Five Hundred');
    assert.equal(numberToIndianWords(12500000), 'One Crore Twenty Five Lakh');
    assert.equal(numberToIndianWords(20500105), 'Two Crore Five Lakh One Hundred Five');
  });
});

describe('currency & date formatters', () => {
  it('formats INR amounts and words in legal style', () => {
    assert.equal(formatLegalRupees(12500), 'Rs.12,500/-');
    assert.equal(formatLegalRupees(125000), 'Rs.1,25,000/-');
    assert.equal(
      formatRupeesWithWords(30000),
      'Rs.30,000/- (Rupees Thirty Thousand Only)'
    );
  });

  it('computes inclusive end dates accurately across 11 months and leap years', () => {
    assert.equal(computeEndDate('2026-02-01', 11), '2026-12-31');
    assert.equal(computeEndDate('2026-01-01', 12), '2026-12-31');
    assert.equal(computeEndDate('2024-02-01', 1), '2024-02-29');
    assert.equal(formatIsoToSlashDate('2026-02-01'), '01/02/2026');
    assert.equal(formatIsoToLongDate('2025-12-01'), '01 December 2025');
  });
});

describe('buildAgreementModel & readiness', () => {
  it('keeps premises Room No. consistent across schedule and receipt in sample template', () => {
    const model = buildAgreementModel(SAMPLE_LEAVE_AND_LICENSE);
    assert.equal(model.licensorFullName, 'SMT. CHHAYA ARVIND PATIL');
    assert.equal(model.licenseeFullName, 'MR. ANKIT GWAL');
    assert.match(model.premisesFull, /Room No\. 102/);
    assert.match(model.premisesFull, /200 Sq\. Ft\./);
    assert.equal(model.durationLabel, '11 Months');
    assert.equal(model.dateRangeLabel, '01/02/2026 to 31/12/2026');
    assert.equal(model.feeDisplay, 'Rs.12,500/-');
    assert.equal(model.feeWords, '(Rupees Twelve Thousand Five Hundred Only)');
    assert.equal(model.depositDisplay, 'Rs.30,000/-');
    assert.equal(model.depositWords, '(Rupees Thirty Thousand Only)');
    assert.equal(model.executionDateLong, '01 December 2025');
    assert.equal(model.receiptDateSlash, '28/02/2025');
  });

  it('reports 100% readiness for sample draft and flags missing bold fields for blank draft', () => {
    const sampleReady = computeAgreementReadiness(SAMPLE_LEAVE_AND_LICENSE);
    assert.equal(sampleReady.pct, 100);
    assert.equal(sampleReady.missing.length, 0);

    const blank = createBlankAgreementDraft('ll-blank');
    const blankReady = computeAgreementReadiness(blank);
    assert.ok(blankReady.pct < 100);
    assert.ok(blankReady.missing.includes('Licensor Name'));
    assert.ok(blankReady.missing.includes('Licensee Name'));
    assert.ok(blankReady.missing.includes('Monthly License Fee'));
    assert.ok(blankReady.missing.includes('Security Deposit'));
  });

  it('sanitizes PDF download filename and selects matching grammatical pronouns', () => {
    assert.equal(
      sanitizeAgreementFilename(SAMPLE_LEAVE_AND_LICENSE),
      'Leave-and-License_ANKIT-GWAL_01-02-2026.pdf'
    );
    assert.equal(getPronouns('female').possessive, 'her');
    assert.equal(getPronouns('male').reflexive, 'himself');
    assert.equal(getPronouns('plural').subject, 'they');
  });
});
