// Money receipt: amount maths, amount in words and the field layout on the pad.

export const DEFAULT_RECEIPT_RATE = 3;
export const PAYMENT_METHODS = ["Cash", "Cheque", "Other"] as const;
export type PaymentMethod = typeof PAYMENT_METHODS[number];
/** Text written on the "by Cash/Cheque" line: the method, or the typed text for Other. */
export const paymentText = (method: PaymentMethod | "", other: string) => method === "Other" ? other.trim() : method;

/** Document amount plus the extra VAT/charge percentage, rounded to paisa. */
export function receiptAmount(base: number, ratePercent: number) {
  const extra = Math.round(base * ratePercent) / 100;
  return { extra, total: Math.round((base + extra) * 100) / 100 };
}

const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const belowHundred = (n: number) => n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ""}`;
const belowThousand = (n: number) => [n >= 100 ? `${ones[Math.floor(n / 100)]} Hundred` : "", belowHundred(n % 100)].filter(Boolean).join(" ");

/** Whole number in words using the Bangladeshi system (thousand, lakh, crore). */
export function numberInWords(value: number): string {
  const n = Math.floor(Math.abs(value));
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7), lakh = Math.floor((n % 1e7) / 1e5), thousand = Math.floor((n % 1e5) / 1e3), rest = n % 1e3;
  if (crore) parts.push(`${numberInWords(crore)} Crore`);
  if (lakh) parts.push(`${belowHundred(lakh)} Lakh`);
  if (thousand) parts.push(`${belowHundred(thousand)} Thousand`);
  if (rest) parts.push(belowThousand(rest));
  return parts.join(" ");
}

/** 20208.6 -> "20,208.60"; whole amounts have no decimals ("19,620"). */
export function takaFigure(amount: number) {
  const paisaTotal = Math.round(amount * 100);
  return (paisaTotal / 100).toLocaleString("en-US", { minimumFractionDigits: paisaTotal % 100 ? 2 : 0, maximumFractionDigits: 2 });
}

/** "20,208.60 (Twenty Thousand Two Hundred Eight Taka and Sixty Paisa Only)" */
export function amountWithWords(amount: number) {
  const paisaTotal = Math.round(amount * 100);
  const taka = Math.floor(paisaTotal / 100), paisa = paisaTotal % 100;
  const words = `${numberInWords(taka)} Taka${paisa ? ` and ${belowHundred(paisa)} Paisa` : ""} Only`;
  return `${takaFigure(amount)} (${words})`;
}

/** YYYY-MM-DD -> the eight DDMMYYYY digits written in the date boxes. */
export const dateDigits = (isoDate: string) => /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate.slice(8, 10) + isoDate.slice(5, 7) + isoDate.slice(0, 4) : "";

/** Exported PDFs are A4 portrait with the receipt across the top. */
export const A4_MM = { width: 210, height: 297 } as const;

/** Field positions in pixels of the 1600 x 662 receipt pad (210 mm wide). */
export const receiptLayout = {
  width: 1600, height: 662, widthMm: 210,
  lineFields: { receivedFrom: 252, sum: 323, payment: 392, against: 471 }, // text baselines just above the dotted lines
  fieldX: 296, fieldMaxX: 1568,
  serial: { x: 1318, baseline: 137, maxX: 1594 },
  dateBoxes: [1188, 1240, 1300, 1346, 1393, 1441, 1489, 1534, 1585], dateTop: 25, dateBottom: 89,
  signature: { centerX: 1420, bottom: 598, width: 390 }, // centred over the "Authorized Signature" label
} as const;
