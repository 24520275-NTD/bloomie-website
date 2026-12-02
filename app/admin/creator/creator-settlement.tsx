"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { useState, type ChangeEvent } from "react";
import { orderHref } from "./creator-orders";
import { DataCard, EmptyState, StatusBadge } from "./admin-ui";
import { downloadCsv, parseMarketCsv } from "./order-ledger-csv";
import {
  date,
  fulfillment,
  money,
  monthLabel,
  payment,
  rate,
  type Market,
  type MarketRow,
  type Settlement,
  type SettlementLine,
  type SettlementOrder,
} from "./order-ledger-data";

const columns = [
  "Creator",
  "Nhóm",
  "Click",
  "Đơn",
  "Đã duyệt",
  "Chuyển đổi",
  "Doanh thu đã duyệt",
  "Hoa hồng",
  "Phí cố định",
  "Khấu trừ",
  "Tổng phải trả",
  "Thanh toán",
];
const orderColumns = [
  "Mã đơn",
  "Ngày đặt",
  "Mã Creator giới thiệu",
  "Giá trị đơn",
  "Thanh toán",
  "Trạng thái đơn",
];
const marketNames = { tiktok: "TikTok Shop", shopee: "Shopee" };
const stats = [
  "clicks",
  "orders",
  "eligible",
  "revenue",
  "commission",
  "fixed_fee",
  "deductions",
  "payable",
] as const;
const count = (n: number) => n.toLocaleString("vi-VN");
const conversion = (eligible: number, clicks: number) =>
  rate(clicks ? (eligible / clicks) * 100 : 0);

export default function CreatorSettlement({
  data,
  orders,
  month,
  busy,
  canClose,
  onClose,
  onDefer,
  onExclude,
  onPaid,
  onImport,
}: {
  data: Settlement;
  orders: SettlementOrder[];
  month: string;
  busy: boolean;
  canClose: boolean;
  onClose: () => void;
  onDefer: () => void;
  onExclude: (order: string) => void;
  onPaid: (creator: string) => void;
  onImport: (platform: Market, rows: MarketRow[]) => Promise<boolean>;
}) {
  const [importError, setImportError] = useState("");
  const flagged = data.pending.filter((row) => row.flagged);
  const pending = data.pending.filter((row) => !row.flagged);
  const totals = Object.fromEntries(
    stats.map((key) => [
      key,
      data.lines.reduce((sum, line) => sum + line[key], 0),
    ]),
  ) as Record<(typeof stats)[number], number>;
  const work = flagged.length + Number(pending.length > 0);

  function paymentLabel(line: SettlementLine) {
    if (line.paid_at) return "Đã thanh toán";
    if (line.payable === 0) return "Không phát sinh";
    return data.closed_at ? "Chờ thanh toán" : "Chưa chốt";
  }

  function exportReport() {
    downloadCsv(
      `bloomie-doi-soat-${month}.csv`,
      ["Mã Creator", "Tên kênh", ...columns.slice(1)],
      data.lines.map((line) => [
        line.code,
        line.channel,
        line.partner_group ?? "",
        line.clicks,
        line.orders,
        line.eligible,
        conversion(line.eligible, line.clicks),
        line.revenue,
        line.commission,
        line.fixed_fee,
        line.deductions,
        line.payable,
        paymentLabel(line),
      ]),
    );
  }

  async function importReport(
    event: ChangeEvent<HTMLInputElement>,
    platform: Market,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    setImportError("");
    try {
      if (file.size > 1500000) throw new Error("Tệp CSV tối đa 1,5 MB.");
      const rows = parseMarketCsv(await file.text());
      if (
        data.reports[platform] &&
        !window.confirm(
          `Thay báo cáo ${marketNames[platform]} đã lưu cho tháng ${monthLabel(month)}?`,
        )
      )
        return;
      await onImport(platform, rows);
    } catch (error) {
      setImportError(
        error instanceof Error ? error.message : "Không đọc được CSV.",
      );
    }
  }

  return (
    <>
      <div className="cl-between">
        <StatusBadge tone={data.closed_at ? "green" : "amber"}>
          {data.closed_at ? "Đã khóa kỳ" : "Tạm tính"}
        </StatusBadge>
        <div className="cl-toolbar">
          <button
            type="button"
            className="cl-button"
            onClick={exportReport}
            disabled={!data.lines.length}
          >
            <Download size={16} /> Xuất CSV hoa hồng
          </button>
          {!data.closed_at && (
            <button
              type="button"
              className="cl-button"
              data-primary="true"
              disabled={busy || !canClose || work > 0}
              onClick={() => {
                if (
                  window.confirm(
                    `Chốt và khóa số liệu tháng ${monthLabel(month)}?`,
                  )
                )
                  onClose();
              }}
            >
              {work ? `Chốt kỳ (còn ${work} việc)` : "Chốt kỳ"}
            </button>
          )}
        </div>
      </div>
      <p className="cl-strip" data-tone="info">
        {data.closed_at
          ? `Kỳ đã chốt lúc ${date(data.closed_at)}. Khoản trả hàng sau khi chốt được ghi nhận để khấu trừ kỳ sau.`
          : !canClose
            ? "Có thể chốt kỳ sau khi kết thúc tháng."
            : "Khi chốt kỳ, số liệu dùng để tính hoa hồng Creator được khóa."}
      </p>
      {!data.closed_at && work > 0 && (
        <DataCard className="space-y-3">
          <h2>Cần xử lý trước khi chốt kỳ</h2>
          {flagged.map((row) => (
            <div className="cl-strip cl-between" key={row.id} data-tone="error">
              <p>
                <strong>
                  #{row.order_code} · {row.creator_code}
                </strong>{" "}
                · Số điện thoại người mua trùng số của Creator.
              </p>
              <div className="cl-toolbar">
                <Link className="cl-button" href={orderHref(row.id)}>
                  Xem đơn
                </Link>
                <button
                  type="button"
                  className="cl-button"
                  data-primary="true"
                  disabled={busy}
                  onClick={() => onExclude(row.id)}
                >
                  Không tính
                </button>
              </div>
            </div>
          ))}
          {!!pending.length && (
            <div className="cl-strip cl-between" data-tone="warn">
              <div className="min-w-0">
                <p>
                  <strong>
                    {pending.length} đơn đang chờ duyệt ·{" "}
                    {money(
                      pending.reduce(
                        (sum, row) => sum + (row.estimated ?? 0),
                        0,
                      ),
                    )}
                  </strong>
                </p>
                <div className="cl-toolbar">
                  {pending.map((row) => (
                    <Link
                      className="cl-link"
                      key={row.id}
                      href={orderHref(row.id)}
                    >
                      #{row.order_code}
                    </Link>
                  ))}
                </div>
                <small>Đơn chưa đủ điều kiện có thể chuyển sang kỳ sau.</small>
              </div>
              <button
                type="button"
                className="cl-button"
                data-primary="true"
                disabled={busy || !canClose}
                onClick={onDefer}
              >
                Chuyển sang kỳ sau
              </button>
            </div>
          )}
        </DataCard>
      )}
      <DataCard>
        <div className="cl-between">
          <h2>Đơn website trong tháng · {count(orders.length)} đơn</h2>
          <button
            type="button"
            className="cl-button"
            disabled={!orders.length}
            onClick={() =>
              downloadCsv(
                `bloomie-don-website-${month}.csv`,
                orderColumns,
                orders.map((row) => [
                  row.order_code,
                  date(row.created_at),
                  row.creator_code ?? "",
                  row.total_vnd,
                  payment[row.payment_state],
                  fulfillment[row.fulfillment],
                ]),
              )
            }
          >
            <Download size={16} /> Xuất CSV đơn website
          </button>
        </div>
        <div
          className="cl-scroll mt-2"
          role="region"
          tabIndex={0}
          aria-label="Đơn website trong tháng"
        >
          <table className="min-w-[720px]">
            <thead>
              <tr>
                {orderColumns.map((label) => (
                  <th scope="col" key={label}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link className="cl-link" href={orderHref(row.id)}>
                      #{row.order_code}
                    </Link>
                  </td>
                  <td>{date(row.created_at)}</td>
                  <td>{row.creator_code}</td>
                  <td className="cl-num">{money(row.total_vnd)}</td>
                  <td>{payment[row.payment_state]}</td>
                  <td>{fulfillment[row.fulfillment]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!orders.length && (
          <EmptyState>
            <p>Chưa có đơn website trong tháng này.</p>
          </EmptyState>
        )}
      </DataCard>
      <DataCard>
        <div className="cl-between">
          <h2>Website · hoa hồng Bloomie trả</h2>
          <small>Đơn qua mã hoặc link giới thiệu</small>
        </div>
        <div
          className="cl-scroll mt-2"
          role="region"
          tabIndex={0}
          aria-label="Bảng đối soát Creator"
        >
          <table className="min-w-[1080px]">
            <thead>
              <tr>
                {columns.map((label) => (
                  <th scope="col" key={label}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.lines.map((line) => (
                <tr key={line.application_id}>
                  <td>
                    <strong>{line.code}</strong>
                    <small>{line.channel}</small>
                  </td>
                  <td>{line.partner_group ?? "—"}</td>
                  {[
                    count(line.clicks),
                    count(line.orders),
                    count(line.eligible),
                    conversion(line.eligible, line.clicks),
                    money(line.revenue),
                    money(line.commission),
                    money(line.fixed_fee),
                    money(line.deductions),
                    money(line.payable),
                  ].map((value, index) => (
                    <td key={index} className="cl-num">
                      {value}
                    </td>
                  ))}
                  <td>
                    {data.closed_at && line.payable > 0 && !line.paid_at ? (
                      <button
                        type="button"
                        className="cl-button whitespace-nowrap"
                        disabled={busy}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Ghi nhận Bloomie đã trả ${money(line.payable)} cho ${line.code}?`,
                            )
                          )
                            onPaid(line.application_id);
                        }}
                      >
                        Ghi đã trả
                      </button>
                    ) : (
                      <StatusBadge tone={line.paid_at ? "green" : ""}>
                        {paymentLabel(line)}
                      </StatusBadge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            {!!data.lines.length && (
              <tfoot>
                <tr>
                  <td colSpan={2}>Tổng</td>
                  {[
                    count(totals.clicks),
                    count(totals.orders),
                    count(totals.eligible),
                    conversion(totals.eligible, totals.clicks),
                    money(totals.revenue),
                    money(totals.commission),
                    money(totals.fixed_fee),
                    money(totals.deductions),
                    money(totals.payable),
                  ].map((value, index) => (
                    <td className="cl-num" key={index}>
                      {value}
                    </td>
                  ))}
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        {!data.lines.length && (
          <EmptyState>
            <p>Chưa có dữ liệu hoa hồng Creator trong tháng.</p>
          </EmptyState>
        )}
        <small className="mt-2">
          Chuyển đổi = đơn đã duyệt / lượt click. Đơn phải đã giao, đã thu tiền,
          hết hạn đổi trả và được xử lý cờ trùng số trước khi tính hoa hồng.
        </small>
      </DataCard>
      <DataCard className="space-y-3">
        <div className="cl-between">
          <h2>Sàn TMĐT · chỉ để đánh giá Creator</h2>
          <button
            type="button"
            className="cl-link"
            onClick={() =>
              downloadCsv(
                "bloomie-mau-nhap-bao-cao.csv",
                ["creator_code", "clicks", "orders", "revenue", "commission"],
                [],
              )
            }
          >
            Tải CSV mẫu
          </button>
        </div>
        <p>
          Số liệu nhập từ Seller Center dùng để so sánh hiệu quả từng Creator.
          Hoa hồng do sàn trả.
        </p>
        <div className="cl-market">
          {(Object.keys(marketNames) as Market[]).map((platform) => {
            const report = data.reports[platform];
            return (
              <article className="cl-note" key={platform}>
                <div className="cl-between">
                  <div>
                    <strong>{marketNames[platform]}</strong>
                    <small>
                      {report
                        ? `${report.rows.length} dòng · Nhập lúc ${date(report.imported_at)}`
                        : `Chưa nhập báo cáo tháng ${monthLabel(month)}`}
                    </small>
                  </div>
                  <label className="cl-button">
                    Nhập CSV
                    <input
                      type="file"
                      aria-label={`Nhập CSV ${marketNames[platform]}`}
                      accept=".csv,text/csv"
                      disabled={busy}
                      onChange={(event) => void importReport(event, platform)}
                    />
                  </label>
                </div>
                {report && (
                  <details className="mt-2">
                    <summary className="cursor-pointer">Xem báo cáo</summary>
                    <div className="cl-scroll max-h-64">
                      <table className="min-w-[400px]">
                        <thead>
                          <tr>
                            {[
                              "Creator",
                              "Lượt click",
                              "Đơn",
                              "Doanh thu",
                              "Hoa hồng",
                            ].map((header) => (
                              <th scope="col" key={header}>
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {report.rows.map((row, index) => (
                            <tr key={index}>
                              <td>{row.code}</td>
                              <td>{count(row.clicks)}</td>
                              <td>{count(row.orders)}</td>
                              <td>{money(row.revenue)}</td>
                              <td>{money(row.commission)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}
              </article>
            );
          })}
        </div>
        {importError && (
          <p role="alert" className="cl-strip" data-tone="error">
            {importError}
          </p>
        )}
      </DataCard>
    </>
  );
}
