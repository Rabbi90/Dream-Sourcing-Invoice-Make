import assert from 'node:assert/strict';
import test from 'node:test';
import { amountWithWords, dateDigits, numberInWords, receiptAmount } from '../lib/money-receipt.ts';

test('the default 3% is added to the document amount and rounded to paisa', () => {
  assert.deepEqual(receiptAmount(19620, 3), { extra: 588.6, total: 20208.6 });
  assert.deepEqual(receiptAmount(19620, 0), { extra: 0, total: 19620 });
  assert.deepEqual(receiptAmount(5.45, 7.5), { extra: 0.41, total: 5.86 });
});
test('amounts are written in words with the Bangladeshi lakh and crore system', () => {
  assert.equal(numberInWords(1), 'One');
  assert.equal(numberInWords(0), 'Zero');
  assert.equal(numberInWords(115), 'One Hundred Fifteen');
  assert.equal(numberInWords(20208), 'Twenty Thousand Two Hundred Eight');
  assert.equal(numberInWords(1525370), 'Fifteen Lakh Twenty Five Thousand Three Hundred Seventy');
  assert.equal(numberInWords(123456789), 'Twelve Crore Thirty Four Lakh Fifty Six Thousand Seven Hundred Eighty Nine');
  assert.equal(numberInWords(1000000000), 'One Hundred Crore');
});
test('the sum of taka shows the figure followed by the words', () => {
  assert.equal(amountWithWords(1), '1 (One Taka Only)');
  assert.equal(amountWithWords(20208.6), '20,208.60 (Twenty Thousand Two Hundred Eight Taka and Sixty Paisa Only)');
  assert.equal(amountWithWords(100000), '100,000 (One Lakh Taka Only)');
  assert.equal(amountWithWords(0.05), '0.05 (Zero Taka and Five Paisa Only)');
});
test('the date fills the eight boxes as DDMMYYYY', () => {
  assert.equal(dateDigits('2026-12-01'), '01122026');
  assert.equal(dateDigits('not a date'), '');
});
