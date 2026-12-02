/**
 * Minimal browser-side .xlsx reader (no dependency): an .xlsx file is a zip of
 * XML parts. Reads the first worksheet into a table of strings, the same shape
 * `parseCsv` returns. Frontend-only; the file never leaves the browser.
 */

interface ZipEntry {
  method: number;
  compressedSize: number;
  offset: number;
}

const decoder = new TextDecoder("utf-8");

function readZipDirectory(view: DataView): Map<string, ZipEntry> {
  // End-of-central-directory record: signature 0x06054b50, searched from the end.
  let eocd = -1;
  for (
    let i = view.byteLength - 22;
    i >= Math.max(0, view.byteLength - 65557);
    i -= 1
  ) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("The file is not a valid .xlsx workbook.");
  const count = view.getUint16(eocd + 10, true);
  let pos = view.getUint32(eocd + 16, true);
  const entries = new Map<string, ZipEntry>();
  for (let n = 0; n < count; n += 1) {
    if (view.getUint32(pos, true) !== 0x02014b50)
      throw new Error("The workbook is corrupted.");
    const method = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const nameLength = view.getUint16(pos + 28, true);
    const extraLength = view.getUint16(pos + 30, true);
    const commentLength = view.getUint16(pos + 32, true);
    const offset = view.getUint32(pos + 42, true);
    const name = decoder.decode(
      new Uint8Array(view.buffer, view.byteOffset + pos + 46, nameLength),
    );
    entries.set(name, { method, compressedSize, offset });
    pos += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function readEntry(view: DataView, entry: ZipEntry): Promise<string> {
  const start = entry.offset;
  if (view.getUint32(start, true) !== 0x04034b50)
    throw new Error("The workbook is corrupted.");
  const nameLength = view.getUint16(start + 26, true);
  const extraLength = view.getUint16(start + 28, true);
  const dataStart = start + 30 + nameLength + extraLength;
  const data = new Uint8Array(
    view.buffer,
    view.byteOffset + dataStart,
    entry.compressedSize,
  );
  if (entry.method === 0) return decoder.decode(data);
  if (entry.method !== 8)
    throw new Error("This workbook uses an unsupported compression method.");
  const stream = new Blob([data.slice()])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  return decoder.decode(await new Response(stream).arrayBuffer());
}

function xml(text: string): Document {
  return new DOMParser().parseFromString(text, "application/xml");
}

/** "AB12" -> 27 (zero-based column index). */
function columnIndex(ref: string): number {
  let n = 0;
  for (const ch of ref.replace(/[^A-Z]/gi, "").toUpperCase())
    n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function textOf(node: Element | null): string {
  if (!node) return "";
  return Array.from(node.getElementsByTagName("t"))
    .map((t) => t.textContent ?? "")
    .join("");
}

const encoder = new TextEncoder();

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function xmlEscape(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function cellRef(row: number, col: number): string {
  let n = col + 1;
  let letters = "";
  while (n > 0) {
    n -= 1;
    letters = String.fromCharCode(65 + (n % 26)) + letters;
    n = Math.floor(n / 26);
  }
  return `${letters}${row}`;
}

function worksheetXml(rows: readonly (readonly string[])[]): string {
  const body = rows
    .map((cells, rowIndex) => {
      const rowNumber = rowIndex + 1;
      const cellXml = cells
        .map(
          (value, colIndex) =>
            `<c r="${cellRef(rowNumber, colIndex)}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`,
        )
        .join("");
      return `<row r="${rowNumber}">${cellXml}</row>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
}

interface ZipPart {
  name: string;
  data: Uint8Array;
}

/** Minimal ZIP writer (stored, no compression) for the handful of OOXML parts below. */
function zipParts(parts: ZipPart[]): Blob {
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const part of parts) {
    const name = encoder.encode(part.name);
    const crc = crc32(part.data);
    const header = new Uint8Array(30 + name.length);
    const h = new DataView(header.buffer as ArrayBuffer);
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x0800, true); // UTF-8 file name
    h.setUint16(8, 0, true); // stored
    h.setUint16(10, 0, true);
    h.setUint16(12, 0, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, part.data.length, true);
    h.setUint32(22, part.data.length, true);
    h.setUint16(26, name.length, true);
    h.setUint16(28, 0, true);
    header.set(name, 30);

    const directory = new Uint8Array(46 + name.length);
    const d = new DataView(directory.buffer as ArrayBuffer);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint16(8, 0x0800, true);
    d.setUint16(10, 0, true);
    d.setUint16(12, 0, true);
    d.setUint16(14, 0, true);
    d.setUint32(16, crc, true);
    d.setUint32(20, part.data.length, true);
    d.setUint32(24, part.data.length, true);
    d.setUint16(28, name.length, true);
    d.setUint16(30, 0, true);
    d.setUint16(32, 0, true);
    d.setUint16(34, 0, true);
    d.setUint16(36, 0, true);
    d.setUint32(38, 0, true);
    d.setUint32(42, offset, true);
    directory.set(name, 46);

    local.push(header, part.data);
    central.push(directory);
    offset += header.length + part.data.length;
  }

  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer as ArrayBuffer);
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(4, 0, true);
  e.setUint16(6, 0, true);
  e.setUint16(8, parts.length, true);
  e.setUint16(10, parts.length, true);
  e.setUint32(12, centralSize, true);
  e.setUint32(16, offset, true);
  e.setUint16(20, 0, true);

  const asBuffer = (bytes: Uint8Array): ArrayBuffer =>
    bytes.slice().buffer as ArrayBuffer;
  return new Blob(
    [...local.map(asBuffer), ...central.map(asBuffer), asBuffer(end)],
    {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  );
}

/** Builds a single-sheet .xlsx workbook from a table of strings. */
export function buildXlsx(rows: readonly (readonly string[])[]): Blob {
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Products" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`;
  const part = (name: string, text: string): ZipPart => ({
    name,
    data: encoder.encode(text),
  });

  return zipParts([
    part("[Content_Types].xml", contentTypes),
    part("_rels/.rels", rootRels),
    part("xl/workbook.xml", workbook),
    part("xl/_rels/workbook.xml.rels", workbookRels),
    part("xl/worksheets/sheet1.xml", worksheetXml(rows)),
  ]);
}

export function downloadXlsx(
  filename: string,
  rows: readonly (readonly string[])[],
): void {
  const blob = buildXlsx(rows);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function parseXlsx(buffer: ArrayBuffer): Promise<string[][]> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error(
      "This browser cannot read Excel files. Save the sheet as CSV and upload it again.",
    );
  }
  const view = new DataView(buffer);
  const entries = readZipDirectory(view);
  const read = async (name: string) => {
    const entry = entries.get(name);
    return entry ? readEntry(view, entry) : null;
  };

  // First sheet: workbook.xml -> relationship id -> target part (falls back to sheet1.xml).
  let sheetPath = "xl/worksheets/sheet1.xml";
  const workbook = await read("xl/workbook.xml");
  const rels = await read("xl/_rels/workbook.xml.rels");
  if (workbook && rels) {
    const first = xml(workbook).getElementsByTagName("sheet")[0];
    const rid =
      first?.getAttribute("r:id") ??
      first?.getAttributeNS(
        "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
        "id",
      );
    const rel = Array.from(xml(rels).getElementsByTagName("Relationship")).find(
      (r) => r.getAttribute("Id") === rid,
    );
    const target = rel?.getAttribute("Target");
    if (target)
      sheetPath = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
  }
  const sheetXml = await read(sheetPath);
  if (!sheetXml) throw new Error("The workbook has no readable worksheet.");

  const shared: string[] = [];
  const sharedXml = await read("xl/sharedStrings.xml");
  if (sharedXml) {
    for (const si of Array.from(xml(sharedXml).getElementsByTagName("si")))
      shared.push(textOf(si));
  }

  const table: string[][] = [];
  for (const row of Array.from(xml(sheetXml).getElementsByTagName("row"))) {
    const cells: string[] = [];
    for (const c of Array.from(row.getElementsByTagName("c"))) {
      const ref = c.getAttribute("r") ?? "";
      const type = c.getAttribute("t");
      const raw = c.getElementsByTagName("v")[0]?.textContent ?? "";
      let value = raw;
      if (type === "s") value = shared[Number(raw)] ?? "";
      else if (type === "inlineStr") value = textOf(c);
      else if (type === "b") value = raw === "1" ? "TRUE" : "FALSE";
      cells[ref ? columnIndex(ref) : cells.length] = value;
    }
    const filled = Array.from(cells, (v) => v ?? "");
    if (filled.some((v) => v.trim() !== "")) table.push(filled);
  }
  return table;
}
