/** Minimal RFC-style CSV line parser (handles quoted fields). */
export function parseCsv(text: string): string[][] {
  const lines: string[] = [];
  let row = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const next = text[i + 1];

    if (c === '"') {
      if (inQuotes && next === '"') {
        row += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (!inQuotes && (c === "\n" || (c === "\r" && next === "\n"))) {
      if (c === "\r") i++;
      if (row.trim() !== "") lines.push(row);
      row = "";
      continue;
    }

    if (!inQuotes && c === "\r") {
      if (row.trim() !== "") lines.push(row);
      row = "";
      continue;
    }

    row += c;
  }

  if (row.trim() !== "") lines.push(row);

  return lines.map((line) => {
    const cells: string[] = [];
    let cell = "";
    let q = false;
    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      const nx = line[j + 1];
      if (ch === '"') {
        if (q && nx === '"') {
          cell += '"';
          j++;
        } else {
          q = !q;
        }
        continue;
      }
      if (ch === "," && !q) {
        cells.push(cell.trim());
        cell = "";
        continue;
      }
      cell += ch;
    }
    cells.push(cell.trim());
    return cells;
  });
}

/** RFC4180-ish serialization for the first two logical rows (matches parseCsv). */
export function buildTwoRowCsvPreview(parsed: string[][]): string {
  if (parsed.length < 2) return "";
  const fmt = (row: string[]) =>
    row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",");
  return `${fmt(parsed[0])}\n${fmt(parsed[1])}`;
}
