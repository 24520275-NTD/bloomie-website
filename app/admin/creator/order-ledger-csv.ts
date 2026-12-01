import type { MarketRow } from "./order-ledger-data";

const fields = {
  code: [
    "creator_code",
    "ma_creator",
    "creator",
    "creator_username",
    "affiliate_username",
    "username",
    "ten_nguoi_sang_tao",
  ],
  clicks: ["clicks", "click", "luot_click", "luot_nhap", "product_clicks"],
  orders: ["orders", "order_count", "so_don", "don_hang", "affiliate_orders"],
  revenue: ["revenue", "gmv", "affiliate_gmv", "doanh_thu", "doanh_thu_thuan"],
  commission: [
    "commission",
    "affiliate_commission",
    "estimated_commission",
    "hoa_hong",
  ],
};

const normalize = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/_$/g, "");

export function parseMarketCsv(source: string): MarketRow[] {
  const input = source.replace(/^\uFEFF/, "");
  const header = input.split(/\r?\n/, 1)[0];
  const delimiter = header.includes("\t")
    ? "\t"
    : header.includes(";")
      ? ";"
      : ",";
  const table: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  let finishedQuote = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        value += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
        finishedQuote = true;
      } else value += char;
    } else if (char === delimiter) {
      row.push(value);
      value = "";
      finishedQuote = false;
    } else if (char === "\n" || char === "\r") {
      row.push(value);
      if (row.some((cell) => cell.trim())) table.push(row);
      row = [];
      value = "";
      finishedQuote = false;
      if (char === "\r" && input[i + 1] === "\n") i++;
    } else if (finishedQuote || (char === '"' && value)) {
      throw new Error("Định dạng CSV không hợp lệ.");
    } else if (char === '"') {
      quoted = true;
    } else {
      value += char;
    }
  }
  if (quoted) throw new Error("Có ô CSV chưa đóng dấu ngoặc kép.");
  if (row.some((cell) => cell.trim()) || value.trim())
    table.push([...row, value]);

  const headers = table.shift()?.map(normalize) ?? [];
  if (!table.length || table.length > 5000)
    throw new Error("Báo cáo cần từ 1 đến 5.000 dòng.");
  const columns = Object.entries(fields).map(([key, aliases]) => {
    const matches = headers.flatMap((name, index) =>
      aliases.includes(name) ? [index] : [],
    );
    if (matches.length !== 1)
      throw new Error(
        "Hãy dùng đúng 5 cột trong CSV mẫu hoặc đổi tên các cột tương ứng.",
      );
    return [key as keyof MarketRow, matches[0]] as const;
  });
  return table.map((line, index) => {
    if (line.length !== headers.length)
      throw new Error(`Dòng ${index + 2} sai số cột.`);
    const values = Object.fromEntries(
      columns.map(([key, position]) => {
        const cell = line[position].trim();
        if (key === "code") {
          if (!/^[\p{L}\p{N}@_.-]{1,80}$/u.test(cell))
            throw new Error(`Mã Creator ở dòng ${index + 2} không hợp lệ.`);
          return [key, cell];
        }
        const trimmed = cell.replace(/\s*(?:đ|₫|vnd)$/i, "");
        const digits = /^\d{1,3}(?:[., ]\d{3})+$/.test(trimmed)
          ? trimmed.replace(/[., ]/g, "")
          : trimmed;
        if (!/^\d{1,12}$/.test(digits))
          throw new Error(
            `Số liệu ở dòng ${index + 2} phải là số nguyên không âm.`,
          );
        return [key, Number(digits)];
      }),
    );
    return values as MarketRow;
  });
}

export function downloadCsv(
  name: string,
  headers: string[],
  rows: (string | number)[][],
) {
  const safeCell = (value: string | number) => {
    const text = String(value);
    const neutral =
      typeof value === "string" && /^[\s]*[=+@-]/.test(text)
        ? "'" + text
        : text;
    return '"' + neutral.replaceAll('"', '""') + '"';
  };
  const csv =
    "\uFEFF" +
    [headers, ...rows].map((row) => row.map(safeCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
