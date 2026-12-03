"use client";

import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bangladeshDate, type HistorySummary } from "@/lib/document-history";
import { A4_MM, amountWithWords, dateDigits, DEFAULT_RECEIPT_ADJUSTMENT, PAYMENT_METHODS, paymentText, RECEIPT_OPERATIONS, receiptAmount, receiptLayout as L, takaFigure, validAdjustment, type PaymentMethod, type ReceiptOperation } from "@/lib/money-receipt";

// The preview and the PDF are the same canvas, drawn at twice the pad's resolution.
const SCALE = 2;
const INK = "#111827";
const FONT = '"IBM Plex Sans Arabic", Arial, sans-serif';
type Assets = { pad: HTMLImageElement; signature: HTMLImageElement };
type Fields = { receivedFrom: string; operation: ReceiptOperation; rate: string; payment: PaymentMethod | ""; paymentOther: string; against: string; date: string; serial: string };

let assets: Promise<Assets> | null = null;
function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The receipt template image could not be loaded."));
    image.src = src;
  });
}
function receiptAssets() {
  assets ??= Promise.all([loadImage("/money-receipt-pad.jpg"), loadImage("/authorized-signature-transparent.png"), document.fonts.load(`500 30px ${FONT}`)])
    .then(([pad, signature]) => ({ pad, signature }))
    .catch(error => { assets = null; throw error; });
  return assets;
}

// Long values shrink to fit their dotted line instead of running past it.
function writeLine(context: CanvasRenderingContext2D, text: string, x: number, baseline: number, maxX: number, size = 30) {
  let current = size;
  const font = () => { context.font = `500 ${current * SCALE}px ${FONT}`; };
  font();
  while (current > 18 && context.measureText(text).width > (maxX - x) * SCALE) { current -= 1; font(); }
  context.fillText(text, x * SCALE, baseline * SCALE, (maxX - x) * SCALE);
}

function drawReceipt(canvas: HTMLCanvasElement, { pad, signature }: Assets, fields: Fields, sumText: string) {
  canvas.width = L.width * SCALE;
  canvas.height = L.height * SCALE;
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(pad, 0, 0, canvas.width, canvas.height);
  context.fillStyle = INK;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  writeLine(context, fields.receivedFrom.trim(), L.fieldX, L.lineFields.receivedFrom, L.fieldMaxX);
  writeLine(context, sumText, L.fieldX, L.lineFields.sum, L.fieldMaxX);
  writeLine(context, paymentText(fields.payment, fields.paymentOther), L.fieldX, L.lineFields.payment, L.fieldMaxX);
  writeLine(context, fields.against.trim(), L.fieldX, L.lineFields.against, L.fieldMaxX);
  writeLine(context, fields.serial.trim(), L.serial.x, L.serial.baseline, L.serial.maxX, 28);
  // One digit per date box (DDMMYYYY).
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `500 ${34 * SCALE}px ${FONT}`;
  Array.from(dateDigits(fields.date)).forEach((digit, index) => {
    const center = (L.dateBoxes[index] + L.dateBoxes[index + 1]) / 2;
    context.fillText(digit, center * SCALE, ((L.dateTop + L.dateBottom) / 2 + 2) * SCALE);
  });
  const width = L.signature.width, height = width * signature.naturalHeight / signature.naturalWidth;
  context.drawImage(signature, (L.signature.centerX - width / 2) * SCALE, (L.signature.bottom - height) * SCALE, width * SCALE, height * SCALE);
}

export function MoneyReceiptDialog({ entry, onClose }: { entry: HistorySummary; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState<Assets | null>(null);
  const [problem, setProblem] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [fields, setFields] = useState<Fields>({
    receivedFrom: entry.company, operation: DEFAULT_RECEIPT_ADJUSTMENT.operation, rate: String(DEFAULT_RECEIPT_ADJUSTMENT.value), payment: "", paymentOther: "",
    against: entry.po?.trim() || `Bill No. ${entry.billNo}`, date: bangladeshDate(), serial: entry.billNo,
  });
  const rate = Number(fields.rate);
  const op = RECEIPT_OPERATIONS[fields.operation];
  const validRate = fields.rate.trim() !== "" && validAdjustment(fields.operation, rate);
  // While the value is being typed, an invalid entry leaves the amount unchanged.
  const { exact, change, total } = receiptAmount(entry.total, fields.operation, validRate ? rate : op.percent ? 0 : 1);
  const shownValue = validRate ? rate : op.percent ? 0 : 1;
  const breakdown = op.percent
    ? `Tk ${takaFigure(entry.total)} ${op.symbol} ${shownValue}% (Tk ${takaFigure(Math.abs(change))}) = Tk ${takaFigure(exact)}`
    : `Tk ${takaFigure(entry.total)} ${op.symbol} ${shownValue} = Tk ${takaFigure(exact)}`;
  const sumText = amountWithWords(total);
  const set = (key: keyof Fields) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setStatus(""); if (ready) setProblem(""); setFields(current => ({ ...current, [key]: event.target.value })); };

  useEffect(() => { receiptAssets().then(setReady, error => setProblem(error.message)); }, []);
  useEffect(() => { if (ready && canvas.current) drawReceipt(canvas.current, ready, fields, sumText); }, [ready, fields, sumText]);

  async function download() {
    if (!ready || !canvas.current || saving) return;
    if (!fields.receivedFrom.trim()) { setProblem("Enter who the money was received from."); return; }
    if (!validRate) { setProblem(op.percent ? "Enter a VAT / extra charge from 0 to 100%." : "Enter a number above 0 (up to 1,000) to multiply or divide by."); return; }
    if (!fields.payment) { setProblem("Choose how it was paid: Cash, Cheque or Other."); return; }
    if (!paymentText(fields.payment, fields.paymentOther)) { setProblem("Enter how it was paid in the Other box."); return; }
    if (!dateDigits(fields.date)) { setProblem("Enter the receipt date."); return; }
    setProblem(""); setSaving(true);
    try {
      drawReceipt(canvas.current, ready, fields, sumText);
      const { jsPDF } = await import("jspdf");
      // A4 portrait page with the receipt across the top; the rest stays blank.
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
      pdf.addImage(canvas.current.toDataURL("image/jpeg", .95), "JPEG", 0, 0, A4_MM.width, A4_MM.width * L.height / L.width, undefined, "FAST");
      await pdf.save(`Money-Receipt-${fields.serial.trim().replace(/[^a-z0-9_-]+/gi, "-") || "Dream-Sourcing"}.pdf`, { returnPromise: true });
      setStatus("PDF download started.");
    } catch { setProblem("The receipt PDF could not be created. Please try again."); }
    finally { setSaving(false); }
  }

  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="receipt-dialog" style={{ display: "flex", flexDirection: "column", width: "min(960px, calc(100vw - 32px))", maxWidth: "none", maxHeight: "calc(100vh - 32px)", overflowY: "auto" }}>
      <DialogHeader>
        <DialogTitle>Money receipt</DialogTitle>
        <DialogDescription>For bill <span className="figure">{entry.billNo}</span> · {entry.company}. Check the details, then download the receipt as a PDF.</DialogDescription>
      </DialogHeader>
      {/* Sizing is inline as well as in CSS so the 3200px canvas can never render at full size. */}
      <div className="receipt-preview" style={{ aspectRatio: `${L.width} / ${L.height}`, width: "100%", flexShrink: 0, minHeight: "min-content" }}>
        {ready
          ? <canvas ref={canvas} width={L.width * SCALE} height={L.height * SCALE} style={{ display: "block", width: "100%", height: "auto", borderRadius: 7 }} aria-label="Money receipt preview" role="img"/>
          : problem
            ? <p className="receipt-loading" role="alert">{problem}</p>
            : <div className="receipt-loading" role="status"><LoaderCircle className="animate-spin" aria-hidden="true"/> Preparing receipt preview…</div>}
      </div>
      <div className="receipt-form">
        <label>Received from<Input value={fields.receivedFrom} maxLength={200} onChange={set("receivedFrom")}/></label>
        <label>Against the (PO / reference)<Input value={fields.against} maxLength={200} onChange={set("against")}/></label>
        <div className="receipt-adjustment">
          <span id="receipt-adjustment-label">VAT / extra charge</span>
          <div role="group" aria-labelledby="receipt-adjustment-label">
            <select aria-label="Operation" value={fields.operation} onChange={set("operation")}>{(Object.keys(RECEIPT_OPERATIONS) as ReceiptOperation[]).map(key => <option key={key} value={key}>{RECEIPT_OPERATIONS[key].label}</option>)}</select>
            <Input aria-label={op.percent ? "Percentage" : "Number"} type="number" min={0} max={op.percent ? 100 : 1000} step="any" value={fields.rate} onChange={set("rate")}/>
            {op.percent && <span aria-hidden="true">%</span>}
          </div>
        </div>
        <div className="receipt-payment">
          <label>By cash / cheque<select value={fields.payment} onChange={set("payment")}><option value="" disabled>Choose</option>{PAYMENT_METHODS.map(method => <option key={method} value={method}>{method}</option>)}</select></label>
          {fields.payment === "Other" && <Input aria-label="Other payment method" autoFocus value={fields.paymentOther} maxLength={120} placeholder="Bank transfer, bKash, cheque no. and bank" onChange={set("paymentOther")}/>}
        </div>
        <label>Date<Input type="date" value={fields.date} onChange={set("date")}/></label>
        <label>SL No.<Input className="figure" value={fields.serial} maxLength={40} onChange={set("serial")}/></label>
        <div className="receipt-sum">
          <span>The sum of taka</span>
          <p className="figure">{breakdown}{exact !== total && <> → rounded to Tk {takaFigure(total)}</>}</p>
          <b>{sumText}</b>
        </div>
      </div>
      {problem && ready && <p className="auth-error receipt-message" role="alert">{problem}</p>}
      {status && <p className="auth-success receipt-message" role="status">{status}</p>}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Close</Button>
        <Button onClick={download} disabled={!ready || saving}>{saving ? <LoaderCircle className="animate-spin"/> : <Download/>} Download PDF</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
