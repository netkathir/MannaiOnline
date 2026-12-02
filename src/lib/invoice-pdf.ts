import { formatDate } from "@/lib/frontend-services/calc";
import type { Address, Invoice, Order, StoreSettings } from "@/types/commerce";

/** Totals block shared by the on-screen invoice and the PDF, so the two always agree. */
export function invoiceTotals(
  order: Order,
  money: (value: number) => string,
): [label: string, value: string, detail?: string][] {
  const taxable = order.subtotal - order.discount;
  const rows: [string, string, string?][] = [["Subtotal", money(order.subtotal)]];

  if (order.discount > 0)
    rows.push([
      order.promoCode ? `Discount (${order.promoCode})` : "Discount",
      `- ${money(order.discount)}`,
    ]);
  rows.push(["Taxable value", money(taxable)]);

  // The split saved on the order is used, so later configuration changes never alter an issued invoice.
  if (order.taxType === "CGST+SGST") {
    rows.push([
      "Total GST",
      money(order.tax),
      `CGST: ${money(order.cgst ?? 0)} | SGST: ${money(order.sgst ?? 0)}`,
    ]);
  } else if (order.taxType === "IGST") {
    rows.push(["Total GST", money(order.tax), `IGST: ${money(order.igst ?? order.tax)}`]);
  } else if (order.taxType === undefined) {
    rows.push([
      "Total GST",
      money(order.tax),
      `CGST: ${money(order.tax / 2)} | SGST: ${money(order.tax / 2)}`,
    ]);
  }

  rows.push(["Shipping", order.shipping ? money(order.shipping) : "Free"]);
  return rows;
}

// The built-in PDF fonts have no rupee glyph, so amounts are written with "Rs.".
const rupees = (value: number) =>
  `Rs. ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value)}`;

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
    return image;
  } catch {
    return null; // The invoice is still valid without the logo.
  }
}

/** Builds the invoice as an A4 PDF and downloads it as `<invoice number>.pdf`. */
export async function downloadInvoicePdf(
  invoice: Invoice,
  order: Order,
  settings: StoreSettings,
  printWindow?: Window,
) {
  // Loaded on demand so the PDF libraries stay out of the page bundle.
  const [{ jsPDF }, { autoTable }, logo] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    loadImage("/brand/mannai-online-logo.png"),
  ]);

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const left = 15;
  const right = doc.internal.pageSize.getWidth() - 15;
  const pageBottom = doc.internal.pageSize.getHeight() - 15;
  const lineHeight = 5;

  function write(
    text: string,
    x: number,
    y: number,
    { size = 10, bold = false, align = "left" as "left" | "right", width = 0 } = {},
  ): number {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    const lines: string[] = width ? doc.splitTextToSize(text, width) : [text];
    doc.text(lines, x, y, { align });
    return y + lines.length * lineHeight;
  }

  let y = 15;
  if (logo) {
    const width = 50;
    const height = (width * logo.naturalHeight) / logo.naturalWidth;
    doc.addImage(logo, "PNG", left, y, width, height, undefined, "FAST");
    y += height + 7;
  } else {
    y += 5;
  }

  let sellerY = write(settings.organizationName, left, y, { size: 14, bold: true, width: 100 });
  sellerY = write(settings.organizationAddress, left, sellerY + 1, { width: 90 });
  sellerY = write(`GSTIN: ${settings.organizationGstin}`, left, sellerY);

  let metaY = write(invoice.status === "Void" ? "TAX INVOICE (VOID)" : "TAX INVOICE", right, 39, { size: 14, bold: true, align: "right" }) + 2;
  metaY = write(`No: ${invoice.number}`, right, metaY, { align: "right" });
  metaY = write(`Date: ${formatDate(invoice.issuedAt)}`, right, metaY, { align: "right" });
  metaY = write(`Order: ${order.id}`, right, metaY, { align: "right" });

  y = Math.max(sellerY, metaY);
  doc.setDrawColor(210);
  doc.line(left, y, right, y);
  y += 7;

  function party(
    title: string,
    address: Address,
    x: number,
    align: "left" | "right" = "left",
  ): number {
    const width = 85;
    let at = write(title, x, y, { size: 8, bold: true, align });
    at = write(address.fullName, x, at, { bold: true, width, align });
    at = write(address.line1, x, at, { width, align });
    at = write(`${address.city}, ${address.state} - ${address.pincode}`, x, at, { width, align });
    at = write(`Email: ${order.customerEmail}`, x, at, { width, align });
    return write(`Phone: ${address.phone || "-"}`, x, at, { width, align });
  }

  y = Math.max(
    party("BILLED TO", order.billingAddress, left),
    party("SHIPPED TO", order.shippingAddress, right, "right"),
  );

  let tableBottom = y;
  autoTable(doc, {
    startY: y + 2,
    margin: { left, right: left },
    theme: "plain",
    head: [["Item", "Rate", "Qty", "Amount"]],
    body: order.items.map((item) => [
      `${item.name}\n${item.sku}`,
      rupees(item.price),
      String(item.qty),
      rupees(item.price * item.qty),
    ]),
    styles: { fontSize: 10, cellPadding: 2, lineColor: 210, lineWidth: { bottom: 0.2 } },
    headStyles: { fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: "auto" },
      1: { cellWidth: 32 },
      2: { cellWidth: 16 },
      3: { cellWidth: 32 },
    },
    didParseCell: ({ cell, column }) => {
      if (column.index > 0) cell.styles.halign = "right";
    },
    didDrawPage: ({ cursor }) => {
      if (cursor) tableBottom = cursor.y;
    },
  });

  const totals = invoiceTotals(order, rupees);
  const footer = [
    `Payment: ${order.paymentStatus} via ${order.paymentMethod} (${order.transactionId})`,
    settings.invoiceFooter,
  ];
  y = tableBottom + 8;
  // Keep the totals and footer together on one page.
  const totalsHeight = totals.reduce((height, [, , detail]) => height + (detail ? 10 : 6), 0);
  if (y + totalsHeight + 30 > pageBottom) {
    doc.addPage();
    y = 20;
  }

  const totalsLeft = right - 80;
  for (const [label, value, detail] of totals) {
    write(label, totalsLeft, y);
    y = write(value, right, y, { align: "right" }) + 1;
    if (detail) {
      write(detail, totalsLeft, y, { size: 8 });
      y += 5;
    }
  }
  doc.line(totalsLeft, y - 3, right, y - 3);
  y += 2;
  write("Total", totalsLeft, y, { size: 12, bold: true });
  y = write(rupees(order.total), right, y, { size: 12, bold: true, align: "right" }) + 8;

  doc.line(left, y - 4, right, y - 4);
  for (const text of footer) y = write(text, left, y + 1, { size: 8, width: right - left });

  if (printWindow) {
    doc.autoPrint({ variant: "javascript" });
    printWindow.location.href = doc.output("bloburl").toString();
  } else {
    doc.save(`${invoice.number}.pdf`);
  }
}
