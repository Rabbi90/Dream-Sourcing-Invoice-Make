import assert from 'node:assert/strict';
import test from 'node:test';
import { amountWithWords, dateDigits, numberInWords, receiptAmount, roundTaka, validAdjustment } from '../lib/money-receipt.ts';

test('the default deducts 3% and the total is always whole taka', () => {
  assert.deepEqual(receiptAmount(19620, 'deduct', 3), { exact: 19031.4, change: -588.6, total: 19031 });
  assert.deepEqual(receiptAmount(19620, 'add', 3), { exact: 20208.6, change: 588.6, total: 20209 });
  assert.deepEqual(receiptAmount(20000, 'multiply', 1.05), { exact: 21000, change: 1000, total: 21000 });
  assert.deepEqual(receiptAmount(1150, 'divide', 1.15), { exact: 1000, change: -150, total: 1000 });
  assert.equal(receiptAmount(19620, 'deduct', 0).total, 19620);
});
test('rounding is half up: .50 and above goes up, below .50 goes down', () => {
  assert.equal(roundTaka(19031.4), 19031);
  assert.equal(roundTaka(19031.49), 19031);
  assert.equal(roundTaka(19031.5), 19032);
  assert.equal(roundTaka(19031.6), 19032);
  assert.equal(roundTaka(0.5), 1);
  assert.equal(roundTaka(1.005 * 1000 - 1004.5), 1);
  assert.equal(receiptAmount(1001, 'deduct', 50).total, 501);
});
test('adjustment values are checked for each operation', () => {
  assert.equal(validAdjustment('deduct', 3), true);
  assert.equal(validAdjustment('add', 101), false);
  assert.equal(validAdjustment('multiply', 0), false);
  assert.equal(validAdjustment('divide', 1.15), true);
  assert.equal(validAdjustment('divide', NaN), false);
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
