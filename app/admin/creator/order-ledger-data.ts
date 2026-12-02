export type LedgerRow = {
  id: string;
  order_code: string;
  created_at: string;
  paid_at: string | null;
  total_vnd: number;
  application_id: string | null;
  channel_name: string | null;
  creator_code: string | null;
  referral_source: "code" | "link" | null;
  clicked_at: string | null;
  rate_bps: number | null;
  return_days: number | null;
  return_until: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  settlement_month: string | null;
  locked_month: string | null;
  commission_paid_at: string | null;
  flag_review: "allowed" | "excluded" | null;
  flagged: boolean;
  fulfillment: keyof typeof fulfillment;
  payment_state: keyof typeof payment;
  payment_method: keyof typeof methods;
  estimated: number | null;
  commission_state: keyof typeof commission | null;
  buyer: string;
  buyer_phone: string;
};

export type LedgerDetail = {
  row: LedgerRow;
  items: { name: string; quantity: number; unit_price: number }[];
  events: { at: string; event: string; note: string }[];
};

export type SettlementOrder = Pick<
  LedgerRow,
  | "id"
  | "order_code"
  | "created_at"
  | "creator_code"
  | "total_vnd"
  | "payment_state"
  | "fulfillment"
>;

export type SettlementLine = {
  application_id: string;
  code: string;
  channel: string;
  partner_group: string | null;
  clicks: number;
  orders: number;
  eligible: number;
  revenue: number;
  commission: number;
  fixed_fee: number;
  deductions: number;
  payable: number;
  paid_at?: string | null;
};
export type Pending = Pick<
  LedgerRow,
  "id" | "order_code" | "creator_code" | "estimated" | "flagged"
>;
export type MarketRow = {
  code: string;
  clicks: number;
  orders: number;
  revenue: number;
  commission: number;
};
export type Market = "tiktok" | "shopee";
export type Settlement = {
  closed_at: string | null;
  lines: SettlementLine[];
  pending: Pending[];
  reports: Partial<Record<Market, { rows: MarketRow[]; imported_at: string }>>;
};

export const fulfillment = {
  pending: "Chờ xác nhận",
  shipping: "Đang giao",
  delivered: "Giao thành công",
  returned: "Trả hàng",
  cancelled: "Đã hủy",
};
export const payment = {
  unpaid: "Chưa thu",
  paid: "Đã thu",
  refunded: "Đã hoàn tiền",
  void: "Không thu",
};
export const commission = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  paid: "Đã thanh toán",
  void: "Đã hủy",
};
export const methods = {
  cod: "COD",
  bank: "Chuyển khoản",
  wallet: "Ví Bloomie giả lập",
  demo: "VNPay minh họa",
  unknown: "Chưa xác định",
};
export const actions = {
  ship: "Bàn giao vận chuyển",
  deliver: "Ghi nhận giao thành công",
  collect: "Ghi nhận đã thu tiền",
  cancel: "Ghi nhận hủy đơn",
  return: "Ghi nhận trả hàng",
  refund: "Ghi nhận đã hoàn tiền",
  allow: "Xác nhận tính hoa hồng",
  exclude: "Không tính hoa hồng",
  rate: "Bổ sung tỷ lệ hoa hồng",
  defer: "Chuyển sang kỳ sau",
};
export type Action = keyof typeof actions;

export const money = (value: number | null) =>
  value == null ? "Chưa đặt tỷ lệ" : value.toLocaleString("vi-VN") + " đ";
const dayFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});
const calendarDay = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

export const date = (value: string) => dateFormat.format(new Date(value));
export const day = (value: string) => dayFormat.format(new Date(value));
export const monthNow = () =>
  new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());
export const monthLabel = (month: string) =>
  month.slice(5, 7) + "/" + month.slice(0, 4);
export const rate = (n: number) =>
  n.toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + "%";

export function returnWindow(row: LedgerRow, now: number) {
  if (row.return_days == null) return ["", ""];
  if (row.fulfillment === "cancelled") return ["Không áp dụng", ""];
  if (!row.return_until)
    return ["Chưa bắt đầu", `Tính ${row.return_days} ngày từ lúc giao`];
  const end = new Date(row.return_until).getTime();
  const lastDay = new Date(end - 1).toISOString();
  if (row.fulfillment === "returned")
    return ["Đã trả hàng", `Hạn đến ${day(lastDay)}`];
  if (end <= now) return ["Đã hết hạn", `Hết ngày ${day(lastDay)}`];
  const local = (value: Date) => Date.parse(calendarDay.format(value));
  const days = Math.round(
    (local(new Date(lastDay)) - local(new Date(now))) / 86400000,
  );
  return [
    days > 0 ? `Còn ${days} ngày` : "Hết hạn hôm nay",
    `Đến hết ${day(lastDay)}`,
  ];
}

export function orderActions(row: LedgerRow): Action[] {
  if (!row.application_id) return [];
  const available: Action[] = [];
  if (!row.locked_month) {
    if (row.fulfillment === "pending") available.push("ship");
    if (row.fulfillment === "pending" || row.fulfillment === "shipping")
      available.push("deliver", "cancel");
    if (
      row.payment_state === "unpaid" &&
      !["returned", "cancelled"].includes(row.fulfillment)
    )
      available.push("collect");
    if (row.flagged && !row.flag_review) available.push("allow", "exclude");
    if (row.rate_bps == null) available.push("rate");
  }
  if (row.fulfillment === "delivered") available.push("return");
  if (
    row.payment_state === "paid" &&
    ["returned", "cancelled"].includes(row.fulfillment)
  )
    available.push("refund");
  return available;
}
