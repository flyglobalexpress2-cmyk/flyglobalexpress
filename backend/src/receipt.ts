import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";

export interface ReceiptData {
  id: string;
  createdAt: Date;
  method: string;
  amount: string;
  total: string;
  previouslyPaid: string;
  balance: string;
  business: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  tracking: string;
  service: string;
  origin: string;
  originPostal: string;
  destination: string;
  postal: string;
  country: string;
  sender: string;
  senderPhone: string;
  senderAddress: string;
  receiver: string;
  receiverPhone: string;
  receiverAddress: string;
  contents: string;
  weight: string;
  dimensions: string;
  partner?: string | null;
  awb?: string | null;
  receivedBy: string;
}

const COLORS = {
  navy: "#10213e",
  blue: "#244fca",
  orange: "#f4620a",
  ink: "#142037",
  muted: "#53627a",
  border: "#cbd5e1",
  borderLight: "#e2e8f0",
  soft: "#f4f7fc",
  white: "#ffffff",
  paidBg: "#e7f6ef",
  paidInk: "#0f7b4b",
  paidBorder: "#b7e4ce",
  dueBg: "#fff6e5",
  dueInk: "#9a5b00",
  dueBorder: "#f5d79b",
};

const METHOD_LABELS: Record<string, string> = {
  CASH: "Cash",
  UPI: "UPI",
  CARD: "Card",
  BANK_TRANSFER: "Bank Transfer",
};

function formatDate(d: Date): string {
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
      .format(d)
      .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase()) + " IST"
  );
}

function formatMoney(value: string | number): string {
  const n = Number(value || 0);
  return (
    "INR " +
    n.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function receiptCode(id: string): string {
  return "RCP-" + id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase();
}

function integerToWords(n: number): string {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  if (n === 0) return "Zero";
  if (n < 20) return ones[n];
  if (n < 100)
    return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
  if (n < 1000)
    return (
      ones[Math.floor(n / 100)] +
      " Hundred" +
      (n % 100 ? " " + integerToWords(n % 100) : "")
    );
  if (n < 100000)
    return (
      integerToWords(Math.floor(n / 1000)) +
      " Thousand" +
      (n % 1000 ? " " + integerToWords(n % 1000) : "")
    );
  if (n < 10000000)
    return (
      integerToWords(Math.floor(n / 100000)) +
      " Lakh" +
      (n % 100000 ? " " + integerToWords(n % 100000) : "")
    );
  return (
    integerToWords(Math.floor(n / 10000000)) +
    " Crore" +
    (n % 10000000 ? " " + integerToWords(n % 10000000) : "")
  );
}

function amountInWords(value: string): string {
  const numeric = Number(value || 0);
  if (!Number.isFinite(numeric) || numeric < 0) return "";
  const totalPaise = Math.round(numeric * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  const rupeePart = `${integerToWords(rupees)} ${rupees === 1 ? "Rupee" : "Rupees"}`;
  if (paise === 0) return `${rupeePart} Only`;
  return `${rupeePart} and ${integerToWords(paise)} Paise Only`;
}

function findLogoPath(): string | undefined {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  return [
    path.resolve(dir, "../assets/logo.png"),
    path.resolve(process.cwd(), "assets/logo.png"),
  ].find((f) => existsSync(f));
}

export function renderReceipt(doc: PDFKit.PDFDocument, r: ReceiptData): void {
  const pageW = doc.page.width; // 595.28 for A4
  const margin = 42;
  const contentW = pageW - margin * 2; // 511.28
  const rightX = pageW - margin;
  const isPaid = Number(r.balance) <= 0.009;
  const methodLabel = METHOD_LABELS[r.method] || r.method;

  // Top brand accent strip (navy + orange)
  doc.rect(0, 0, pageW * 0.72, 7).fill(COLORS.navy);
  doc.rect(pageW * 0.72, 0, pageW * 0.28, 7).fill(COLORS.orange);

  // Subtle outer frame for a crisp printed-receipt feel
  const frameTop = 26;
  const frameBottom = doc.page.height - 26;
  doc
    .roundedRect(24, frameTop, pageW - 48, frameBottom - frameTop, 6)
    .lineWidth(0.75)
    .strokeColor(COLORS.borderLight)
    .stroke();

  // Header left: logo + business info
  let leftY = 44;
  const logoPath = findLogoPath();
  if (logoPath) {
    doc.image(logoPath, margin, leftY, { width: 145 });
    leftY += 66;
  } else {
    doc
      .font("Helvetica-Bold")
      .fontSize(20)
      .fillColor(COLORS.navy)
      .text(r.business, margin, leftY);
    leftY += 28;
  }

  doc
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .fillColor(COLORS.ink)
    .text(r.business, margin, leftY, { width: 235 });
  leftY = doc.y + 2;

  doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.muted);
  if (r.address) {
    doc.text(r.address, margin, leftY, { width: 235, lineGap: 1.5 });
    leftY = doc.y + 2;
  }
  const contactParts = [r.phone, r.email].filter(Boolean);
  if (contactParts.length) {
    doc.text(contactParts.join("  |  "), margin, leftY, { width: 235 });
    leftY = doc.y + 2;
  }
  if (r.hours) {
    doc.text("Hours: " + r.hours, margin, leftY, { width: 235 });
    leftY = doc.y + 2;
  }

  // Header right: title, badge, receipt meta
  const metaW = 264;
  const metaX = rightX - metaW;
  let rightY = 48;

  doc
    .font("Helvetica-Bold")
    .fontSize(17)
    .fillColor(COLORS.navy)
    .text("PAYMENT RECEIPT", metaX, rightY, { width: metaW, align: "right" });
  rightY += 26;

  // Status badge pill
  const badgeText = isPaid ? "PAID IN FULL" : "PARTIAL PAYMENT";
  const badgeW = isPaid ? 94 : 114;
  const badgeX = rightX - badgeW;
  doc
    .roundedRect(badgeX, rightY, badgeW, 20, 10)
    .fillAndStroke(
      isPaid ? COLORS.paidBg : COLORS.dueBg,
      isPaid ? COLORS.paidBorder : COLORS.dueBorder,
    );
  doc
    .font("Helvetica-Bold")
    .fontSize(8)
    .fillColor(isPaid ? COLORS.paidInk : COLORS.dueInk)
    .text(badgeText, badgeX, rightY + 6, { width: badgeW, align: "center" });
  rightY += 30;

  // Receipt meta rows
  const drawMeta = (label: string, value: string, valueSize = 8.4) => {
    doc
      .font("Helvetica")
      .fontSize(8.2)
      .fillColor(COLORS.muted)
      .text(label, metaX, rightY, { width: 64, align: "right" });
    doc
      .font("Helvetica-Bold")
      .fontSize(valueSize)
      .fillColor(COLORS.ink)
      .text(value, metaX + 70, rightY, { width: metaW - 70, align: "right" });
    rightY = Math.max(rightY + 14, doc.y + 4);
  };
  drawMeta("Receipt No.", receiptCode(r.id));
  drawMeta("Date", formatDate(r.createdAt));
  drawMeta("Payment Mode", methodLabel);
  drawMeta("Tracking No.", r.tracking, r.tracking.length > 22 ? 7.6 : 8.4);

  // Header divider
  let y = Math.max(leftY, rightY) + 14;
  doc
    .moveTo(margin, y)
    .lineTo(rightX, y)
    .lineWidth(1)
    .strokeColor(COLORS.border)
    .stroke();
  y += 16;

  // Two-column sender / receiver cards
  const gap = 14;
  const cardW = (contentW - gap) / 2;
  const cardPad = 11;
  const innerW = cardW - cardPad * 2;

  const measureCard = (name: string, phone: string, addr: string) => {
    doc.font("Helvetica-Bold").fontSize(9.5);
    const nameH = doc.heightOfString(name || "—", { width: innerW });
    doc.font("Helvetica").fontSize(8.3);
    const phoneH = phone ? doc.heightOfString(phone, { width: innerW }) + 2 : 0;
    const addrH = addr
      ? doc.heightOfString(addr, { width: innerW, lineGap: 1.5 }) + 2
      : 0;
    return cardPad + 14 + nameH + phoneH + addrH + cardPad;
  };

  const cardH = Math.max(
    78,
    measureCard(r.sender, r.senderPhone, r.senderAddress),
    measureCard(r.receiver, r.receiverPhone, r.receiverAddress),
  );

  const drawPartyCard = (
    x: number,
    heading: string,
    name: string,
    phone: string,
    addr: string,
  ) => {
    doc
      .roundedRect(x, y, cardW, cardH, 5)
      .fillAndStroke(COLORS.white, COLORS.border);
    let cy = y + cardPad;
    doc
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .fillColor(COLORS.blue)
      .text(heading.toUpperCase(), x + cardPad, cy, {
        width: innerW,
        characterSpacing: 0.6,
      });
    cy += 13;
    doc
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .fillColor(COLORS.ink)
      .text(name || "—", x + cardPad, cy, { width: innerW });
    cy = doc.y + 2;
    doc.font("Helvetica").fontSize(8.3).fillColor(COLORS.muted);
    if (phone) {
      doc.text(phone, x + cardPad, cy, { width: innerW });
      cy = doc.y + 2;
    }
    if (addr) {
      doc.text(addr, x + cardPad, cy, { width: innerW, lineGap: 1.5 });
    }
  };

  drawPartyCard(
    margin,
    "Received From (Sender)",
    r.sender,
    r.senderPhone,
    r.senderAddress,
  );
  drawPartyCard(
    margin + cardW + gap,
    "Deliver To (Receiver)",
    r.receiver,
    r.receiverPhone,
    r.receiverAddress,
  );
  y += cardH + 14;

  // Shipment details strip
  const hasPartner = Boolean(r.partner || r.awb);
  const stripH = hasPartner ? 70 : 50;
  doc
    .roundedRect(margin, y, contentW, stripH, 5)
    .fillAndStroke(COLORS.soft, COLORS.borderLight);

  const cols = [
    { label: "SERVICE", value: r.service || "Courier Service", w: 125 },
    {
      label: "ROUTE",
      value: `${r.origin} (${r.originPostal}) to ${r.destination} (${r.postal}, ${r.country})`,
      w: 196,
    },
    { label: "CONTENTS", value: r.contents || "—", w: 86 },
    {
      label: "WEIGHT / SIZE",
      value: `${r.weight} kg\n${r.dimensions} cm`,
      w: 104,
    },
  ];
  let cx = margin + 12;
  for (const col of cols) {
    const colW = col.w - 14;
    doc
      .font("Helvetica-Bold")
      .fontSize(7)
      .fillColor(COLORS.muted)
      .text(col.label, cx, y + 10, { width: colW, characterSpacing: 0.5 });
    doc
      .font("Helvetica-Bold")
      .fontSize(8.2)
      .fillColor(COLORS.ink)
      .text(col.value, cx, y + 22, { width: colW, lineGap: 1.2 });
    cx += col.w;
  }

  if (hasPartner) {
    doc
      .moveTo(margin + 12, y + 48)
      .lineTo(rightX - 12, y + 48)
      .lineWidth(0.5)
      .strokeColor(COLORS.border)
      .stroke();
    const partnerLine = [
      r.partner ? `Courier Partner: ${r.partner}` : "",
      r.awb ? `Partner AWB: ${r.awb}` : "",
    ]
      .filter(Boolean)
      .join("     |     ");
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(COLORS.navy)
      .text(partnerLine, margin + 12, y + 55, { width: contentW - 24 });
  }
  y += stripH + 20;

  // Payment breakdown table
  const tableHeaderH = 26;
  doc.rect(margin, y, contentW, tableHeaderH).fill(COLORS.navy);
  doc.font("Helvetica-Bold").fontSize(8.5).fillColor(COLORS.white);
  doc.text("DESCRIPTION", margin + 12, y + 9, { width: 290 });
  doc.text("PAYMENT MODE", margin + 305, y + 9, {
    width: 90,
    align: "center",
  });
  doc.text("AMOUNT", margin + 398, y + 9, {
    width: contentW - 410,
    align: "right",
  });
  y += tableHeaderH;

  // Item row
  const itemDesc = `Courier Shipping Charges — ${r.service || "Shipment"}`;
  const itemSub = `${r.origin} to ${r.destination}  |  Tracking: ${r.tracking}`;
  const rowH = 44;
  doc
    .rect(margin, y, contentW, rowH)
    .fillAndStroke(COLORS.white, COLORS.border);
  doc
    .font("Helvetica-Bold")
    .fontSize(9.2)
    .fillColor(COLORS.ink)
    .text(itemDesc, margin + 12, y + 10, { width: 290 });
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor(COLORS.muted)
    .text(itemSub, margin + 12, y + 25, { width: 290 });
  doc
    .font("Helvetica")
    .fontSize(8.8)
    .fillColor(COLORS.ink)
    .text(methodLabel, margin + 305, y + 16, { width: 90, align: "center" });
  doc
    .font("Helvetica-Bold")
    .fontSize(9.2)
    .fillColor(COLORS.ink)
    .text(formatMoney(r.total), margin + 398, y + 16, {
      width: contentW - 410,
      align: "right",
    });
  y += rowH + 12;

  // Totals panel on right + Amount in words on left
  const totalsW = 240;
  const totalsX = rightX - totalsW;
  const wordsW = contentW - totalsW - 18;

  // Amount in words box on the left
  const wordsText = amountInWords(r.amount);
  if (wordsText) {
    doc
      .roundedRect(margin, y, wordsW, 56, 4)
      .fillAndStroke(COLORS.soft, COLORS.borderLight);
    doc
      .font("Helvetica-Bold")
      .fontSize(7.2)
      .fillColor(COLORS.muted)
      .text("AMOUNT RECEIVED (IN WORDS)", margin + 10, y + 10, {
        width: wordsW - 20,
        characterSpacing: 0.4,
      });
    doc
      .font("Helvetica-Bold")
      .fontSize(8.8)
      .fillColor(COLORS.navy)
      .text(wordsText, margin + 10, y + 24, {
        width: wordsW - 20,
        lineGap: 1.5,
      });
  }

  // Totals rows on the right
  let ty = y;
  const drawTotalRow = (
    label: string,
    value: string,
    opts?: { bold?: boolean; bg?: string; color?: string; size?: number },
  ) => {
    const h = opts?.bg ? 26 : 20;
    if (opts?.bg) {
      doc.rect(totalsX, ty, totalsW, h).fill(opts.bg);
    }
    doc
      .font(opts?.bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(opts?.size || 8.8)
      .fillColor(opts?.color || (opts?.bold ? COLORS.ink : COLORS.muted))
      .text(label, totalsX + 10, ty + (h - 9) / 2, { width: 132 });
    doc
      .font(opts?.bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(opts?.size || 9)
      .fillColor(opts?.color || COLORS.ink)
      .text(value, totalsX + 142, ty + (h - 9) / 2, {
        width: totalsW - 152,
        align: "right",
      });
    ty += h;
  };

  drawTotalRow("Total Shipment Charge", formatMoney(r.total));
  if (Number(r.previouslyPaid) > 0.009) {
    drawTotalRow("Previously Paid", formatMoney(r.previouslyPaid));
  }
  doc
    .moveTo(totalsX, ty + 2)
    .lineTo(rightX, ty + 2)
    .lineWidth(0.75)
    .strokeColor(COLORS.border)
    .stroke();
  ty += 5;
  drawTotalRow("Amount Received", formatMoney(r.amount), {
    bold: true,
    bg: COLORS.soft,
    color: COLORS.navy,
    size: 9.8,
  });
  ty += 2;
  drawTotalRow("Balance Due", formatMoney(r.balance), {
    bold: true,
    bg: isPaid ? COLORS.paidBg : COLORS.dueBg,
    color: isPaid ? COLORS.paidInk : COLORS.dueInk,
    size: 9.5,
  });

  // Payment reference + Authorized signatory section
  const sigY = Math.max(ty, y + 60) + 34;
  doc
    .moveTo(margin, sigY)
    .lineTo(rightX, sigY)
    .lineWidth(0.75)
    .strokeColor(COLORS.borderLight)
    .stroke();

  let refY = sigY + 14;
  doc
    .font("Helvetica-Bold")
    .fontSize(7.5)
    .fillColor(COLORS.muted)
    .text("TRANSACTION DETAILS", margin, refY, {
      width: 280,
      characterSpacing: 0.5,
    });
  refY += 13;
  doc.font("Helvetica").fontSize(8).fillColor(COLORS.muted);
  doc.text(`Reference ID: ${r.id}`, margin, refY, { width: 290 });
  refY += 12;
  doc.text(`Received By: ${r.receivedBy || "Office Staff"}`, margin, refY, {
    width: 290,
  });

  // Right signature box
  const sigBoxX = rightX - 180;
  doc
    .font("Helvetica-Bold")
    .fontSize(8)
    .fillColor(COLORS.navy)
    .text(`For ${r.business}`, sigBoxX, sigY + 14, {
      width: 180,
      align: "center",
    });
  doc
    .moveTo(sigBoxX + 18, sigY + 54)
    .lineTo(rightX - 18, sigY + 54)
    .lineWidth(0.75)
    .strokeColor(COLORS.border)
    .stroke();
  doc
    .font("Helvetica")
    .fontSize(7.8)
    .fillColor(COLORS.muted)
    .text("Authorized Signatory", sigBoxX, sigY + 59, {
      width: 180,
      align: "center",
    });

  // Notes section
  const notesY = sigY + 92;
  doc
    .font("Helvetica-Bold")
    .fontSize(7.5)
    .fillColor(COLORS.muted)
    .text("TERMS & NOTES", margin, notesY, {
      width: contentW,
      characterSpacing: 0.5,
    });
  doc
    .font("Helvetica")
    .fontSize(7.5)
    .fillColor(COLORS.muted)
    .text(
      "1. Please retain this receipt and your tracking number for shipment enquiries.\n" +
        "2. Final transit and customs clearance depend on accurate contents declaration and carrier checks.\n" +
        "3. This is a computer-generated payment receipt issued upon verified parcel payment.",
      margin,
      notesY + 12,
      { width: contentW, lineGap: 2.2 },
    );

  // Footer near bottom of frame (temporarily clear bottom margin so PDFKit never spawns page 2)
  const footerLineY = frameBottom - 48;
  const savedBottomMargin = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;
  doc
    .moveTo(margin, footerLineY)
    .lineTo(rightX, footerLineY)
    .lineWidth(0.6)
    .strokeColor(COLORS.border)
    .stroke();

  doc
    .font("Helvetica-Bold")
    .fontSize(8.5)
    .fillColor(COLORS.navy)
    .text(`Thank you for shipping with ${r.business}!`, margin, footerLineY + 10, {
      width: contentW,
      align: "center",
      lineBreak: false,
    });
  const footerSub = [r.phone, r.email].filter(Boolean).join("  |  ");
  if (footerSub) {
    doc
      .font("Helvetica")
      .fontSize(7.5)
      .fillColor(COLORS.muted)
      .text(footerSub, margin, footerLineY + 25, {
        width: contentW,
        align: "center",
        lineBreak: false,
      });
  }
  doc.page.margins.bottom = savedBottomMargin;
}
