/** Next auto-generated product code (PRD001, PRD002, ...). */
export function nextProductCode(existing: readonly string[]): string {
  const max = existing.reduce((m, code) => {
    const n = /^PRD(\d+)$/i.exec(code)?.[1];
    return n ? Math.max(m, Number(n)) : m;
  }, 0);
  return `PRD${String(max + 1).padStart(3, "0")}`;
}
