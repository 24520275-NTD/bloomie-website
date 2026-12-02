"use client";

import { Clock3 } from "lucide-react";
import {
  AdminSelect,
  DataCard,
  EmptyState,
  FilterBar,
  StatCard,
  StatusBadge,
} from "./admin-ui";
import { useRef, useState, type FormEvent } from "react";
import {
  actions,
  commission,
  date,
  day,
  fulfillment,
  methods,
  money,
  monthLabel,
  orderActions,
  payment,
  rate,
  returnWindow,
  type Action,
  type LedgerDetail,
  type LedgerRow,
} from "./order-ledger-data";

export const orderHref = (id: string) =>
  "/admin/creator/don-hang?order=" + encodeURIComponent(id);
const commissionTone = {
  pending: "amber",
  approved: "green",
  paid: "purple",
  void: "",
} as const;
const paymentTone = {
  unpaid: "amber",
  paid: "green",
  refunded: "",
  void: "",
} as const;
const fulfillmentTone = {
  pending: "amber",
  shipping: "blue",
  delivered: "green",
  returned: "red",
  cancelled: "",
} as const;

function StatusFilter({
  title,
  labels,
  value,
  onChange,
}: {
  title: string;
  labels: Record<string, string>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="cl-field">
      {title}
      <AdminSelect
        value={value}
        onValueChange={onChange}
      >
        <option value="">Tất cả</option>
        {Object.entries(labels).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </AdminSelect>
    </label>
  );
}

export default function CreatorOrders({
  rows,
  now,
  detail,
  selected,
  detailLoading,
  detailError,
  busy,
  onSelect,
  onSave,
}: {
  rows: LedgerRow[];
  now: number;
  detail: LedgerDetail | null;
  selected: string;
  detailLoading: boolean;
  detailError: string;
  busy: boolean;
  onSelect: (id: string) => void;
  onSave: (
    id: string,
    action: Action,
    note: string,
    rateBps: number | null,
    at: string | null,
  ) => Promise<boolean>;
}) {
  const [search, setSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [commissionFilter, setCommissionFilter] = useState("");
  const detailSection = useRef<HTMLElement>(null);
  const query = search.trim().toLocaleLowerCase("vi").replace(/^#/, "");
  const filtered = rows.filter(
    (row) =>
      (!query ||
        [row.order_code, row.creator_code, row.channel_name].some((value) =>
          value?.toLocaleLowerCase("vi").includes(query),
        )) &&
      (!orderFilter || row.fulfillment === orderFilter) &&
      (!paymentFilter || row.payment_state === paymentFilter) &&
      (!commissionFilter || row.commission_state === commissionFilter),
  );

  function show(id: string) {
    onSelect(id);
    detailSection.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  const newest = rows[0];
  return (
    <>
      {newest && (
        <div className="cl-strip cl-between">
          <p className="flex items-start gap-2">
            <Clock3 size={16} className="shrink-0 mt-0.5" />
            <span>
              <strong>Vừa ghi nhận:</strong> đơn #{newest.order_code} lúc{" "}
              {date(newest.created_at)}
              {newest.creator_code && (
                <> · mã <strong>{newest.creator_code}</strong></>
              )}
              {" · "}{money(newest.total_vnd)}
              {newest.commission_state &&
                " · " + commission[newest.commission_state].toLowerCase()}.
            </span>
          </p>
          <button
            type="button"
            className="cl-link"
            onClick={() => show(newest.id)}
          >
            Xem đơn
          </button>
        </div>
      )}
      <section className="cl-metrics" aria-label="Tổng hoa hồng">
        {Object.entries(commission).map(([status, label]) => {
          const group = rows.filter((row) => row.commission_state === status);
          const amount = group.reduce(
            (sum, row) => sum + (row.estimated ?? 0),
            0,
          );
          return (
            <StatCard
              key={status}
              label={label}
              tone={commissionTone[status as keyof typeof commission]}
              value={money(amount)}
              description={
                <>
                  {group.length} đơn
                  {status === "void" ? " · hoa hồng đã loại" : ""}
                </>
              }
            />
          );
        })}
      </section>
      <FilterBar label="Bộ lọc đơn Creator">
        <label className="cl-field">
          Tìm đơn
          <input
            type="search"
            placeholder="Mã đơn hoặc mã Creator"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <StatusFilter
          title="Trạng thái đơn"
          labels={fulfillment}
          value={orderFilter}
          onChange={setOrderFilter}
        />
        <StatusFilter
          title="Thanh toán"
          labels={payment}
          value={paymentFilter}
          onChange={setPaymentFilter}
        />
        <StatusFilter
          title="Hoa hồng"
          labels={commission}
          value={commissionFilter}
          onChange={setCommissionFilter}
        />
      </FilterBar>
      <DataCard className="cl-table">
        <div
          className="cl-scroll"
          role="region"
          tabIndex={0}
          aria-label="Sổ ghi nhận đơn hàng"
        >
          <table className="min-w-[910px]">
            <thead>
              <tr>
                {[
                  "Đơn hàng",
                  "Mã Creator giới thiệu",
                  "Doanh thu thuần",
                  "Thanh toán",
                  "Trạng thái đơn",
                  "Hạn đổi trả",
                  "Hoa hồng",
                ].map((title) => (
                  <th key={title} scope="col">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const [deadline, help] = returnWindow(row, now);
                return (
                  <tr key={row.id} data-selected={row.id === selected}>
                    <td>
                      <button
                        className="cl-link"
                        type="button"
                        aria-expanded={row.id === selected}
                        onClick={() => show(row.id)}
                      >
                        #{row.order_code}
                      </button>
                      <small>Đặt {date(row.created_at)}</small>
                    </td>
                    <td>
                      {row.creator_code && (
                        <>
                          <strong className="wrap-break-word">
                            {row.creator_code}
                          </strong>{" "}
                          <StatusBadge
                            tone={row.referral_source === "link" ? "purple" : "blue"}
                          >
                            {row.referral_source === "link"
                              ? "Link"
                              : row.referral_source === "code"
                                ? "Mã"
                                : "Dữ liệu cũ"}
                          </StatusBadge>
                          <small>{row.channel_name}</small>
                        </>
                      )}
                    </td>
                    <td className="cl-num">{money(row.total_vnd)}</td>
                    <td>
                      <StatusBadge tone={paymentTone[row.payment_state]}>
                        {payment[row.payment_state]}
                      </StatusBadge>
                      <small>{methods[row.payment_method]}</small>
                    </td>
                    <td>
                      <StatusBadge tone={fulfillmentTone[row.fulfillment]}>
                        {fulfillment[row.fulfillment]}
                      </StatusBadge>
                      {row.flagged && !row.flag_review && (
                        <small>Cần kiểm tra trùng số điện thoại</small>
                      )}
                      {row.delivered_at ? (
                        <small>{day(row.delivered_at)}</small>
                      ) : (
                        row.shipped_at && (
                          <small>Bàn giao {day(row.shipped_at)}</small>
                        )
                      )}
                    </td>
                    <td>
                      {deadline}
                      <small>{help}</small>
                    </td>
                    <td className="cl-num">
                      {row.commission_state && (
                        <>
                          <strong>
                            {money(row.commission_state === "void" ? 0 : row.estimated)}
                          </strong>
                          <div className="mt-1">
                            <StatusBadge tone={commissionTone[row.commission_state]}>
                              {commission[row.commission_state]}
                            </StatusBadge>
                          </div>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <EmptyState>
            <p>Không có đơn trong khoảng thời gian hoặc bộ lọc đã chọn.</p>
          </EmptyState>
        )}
      </DataCard>
      <section
        ref={detailSection}
        className={selected ? "cl-box cl-detail" : "cl-detail"}
        aria-label="Chi tiết ghi nhận"
      >
        {detailLoading ? (
          <p role="status">Đang tải chi tiết đơn…</p>
        ) : detailError ? (
          <p role="alert">{detailError}</p>
        ) : (
          detail && (
            <OrderDetail
              key={detail.row.id}
              detail={detail}
              now={now}
              busy={busy}
              onSave={onSave}
            />
          )
        )}
      </section>
    </>
  );
}

function OrderDetail({
  detail,
  now,
  busy,
  onSave,
}: Pick<Parameters<typeof CreatorOrders>[0], "busy" | "onSave" | "now"> & {
  detail: LedgerDetail;
}) {
  const { row, items, events } = detail;
  const [action, setAction] = useState<Action | "">("");
  const available = orderActions(row);
  const [deadline, help] = returnWindow(row, now);
  const itemTotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unit_price,
    0,
  );
  const referral =
    row.referral_source === "link"
      ? "Khách đến qua link giới thiệu"
      : row.referral_source === "code"
        ? "Khách nhập mã ở bước đặt hàng"
        : "Đã gắn Creator trước khi lưu nguồn giới thiệu";
  const fields = [
    [
      "Mã Creator giới thiệu",
      [row.creator_code, row.channel_name].filter(Boolean).join(" · "),
    ],
    ["Cách ghi nhận", row.application_id ? referral : "Mua trực tiếp"],
    ["Thanh toán", methods[row.payment_method]],
    ["Trạng thái thanh toán", payment[row.payment_state]],
    [
      "Giá trị hàng · Giảm giá",
      items.length
        ? money(itemTotal) +
          " · " +
          money(Math.max(0, itemTotal - row.total_vnd))
        : "Chưa có chi tiết",
    ],
    [
      row.application_id ? "Doanh thu thuần (tính hoa hồng)" : "Doanh thu thuần",
      money(row.total_vnd),
    ],
    ["Hạn đổi trả", [deadline, help].filter(Boolean).join(" · ")],
    [
      row.rate_bps == null
        ? "Hoa hồng"
        : `Hoa hồng (${rate(row.rate_bps / 100)})`,
      row.commission_state
        ? money(row.commission_state === "void" ? 0 : row.estimated) +
          " · " + commission[row.commission_state]
        : "",
    ],
  ];
  const timeline = [
    ...(row.clicked_at
      ? [
          {
            title: "Khách bấm link ?ref=" + row.creator_code,
            at: row.clicked_at,
          },
        ]
      : []),
    {
      title: row.application_id ? "Đặt hàng và ghi nhận Creator" : "Đặt hàng",
      at: row.created_at,
    },
    ...(row.paid_at && (row.payment_method === "bank" || !row.application_id)
      ? [{ title: "Hệ thống ghi nhận thanh toán", at: row.paid_at }]
      : []),
    ...events.map((event) => ({
      title: [actions[event.event as Action] ?? event.event, event.note]
        .filter(Boolean)
        .join(" · "),
      at: event.at,
    })),
    ...(row.commission_paid_at
      ? [{ title: "Đã ghi nhận trả hoa hồng", at: row.commission_paid_at }]
      : []),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action || busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const occurred = String(fields.get("occurred") ?? "");
    if (
      await onSave(
        row.id,
        action,
        String(fields.get("note") ?? ""),
        action === "rate" ? Math.round(Number(fields.get("rate")) * 100) : null,
        occurred ? occurred + "+07:00" : null,
      )
    ) {
      setAction("");
      form.reset();
    }
  }

  return (
    <>
      <header className="cl-between">
        <div>
          <small>Chi tiết ghi nhận</small>
          <h2>#{row.order_code}</h2>
          <p>
            Đặt {date(row.created_at)}
            {items.length > 0 &&
              " · " +
                items
                  .map((item) => `${item.name} × ${item.quantity}`)
                  .join(", ")}
          </p>
        </div>
        <div className="cl-toolbar">
          <StatusBadge tone={fulfillmentTone[row.fulfillment]}>
            {fulfillment[row.fulfillment]}
          </StatusBadge>
          <StatusBadge tone={paymentTone[row.payment_state]}>
            {payment[row.payment_state]}
          </StatusBadge>
          {row.commission_state && (
            <StatusBadge tone={commissionTone[row.commission_state]}>
              Hoa hồng: {commission[row.commission_state]}
            </StatusBadge>
          )}
        </div>
      </header>
      <div className="cl-detail-grid">
        <div>
          <dl>
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {row.creator_code && (
            <p className="cl-note">
              <strong>Vì sao ghi nhận cho Creator này:</strong> {referral} ·{" "}
              {row.creator_code}.
            </p>
          )}
          <small className="mt-3">
            Người mua: {row.buyer} · {row.buyer_phone}
          </small>
          {row.flagged && (
            <div
              className="cl-strip mt-3"
              data-tone={row.flag_review ? "info" : "error"}
            >
              Số điện thoại người mua trùng số của Creator.{" "}
              {row.flag_review === "allowed"
                ? "Admin đã xác nhận tính hoa hồng."
                : row.flag_review === "excluded"
                  ? "Admin đã loại hoa hồng."
                  : "Cần admin xác nhận."}
            </div>
          )}
        </div>
        <div>
          <strong>Dòng thời gian</strong>
          <ol className="cl-timeline">
            {timeline.map((event, index) => (
              <li key={index}>
                <div>
                  <strong>{event.title}</strong>
                  <small>{date(event.at)}</small>
                </div>
              </li>
            ))}
            {row.return_until && row.commission_state !== "void" && (
              <li data-future={Date.parse(row.return_until) > now}>
                <div>
                  <strong>
                    {Date.parse(row.return_until) > now
                      ? "Dự kiến hết hạn đổi trả"
                      : "Hết hạn đổi trả"}
                  </strong>
                  <small>{date(row.return_until)}</small>
                </div>
              </li>
            )}
            {row.settlement_month && !row.commission_paid_at && row.commission_state !== "void" && (
              <li data-future="true">
                <div>
                  <strong>
                    {row.locked_month
                      ? "Đã chốt, chờ trả hoa hồng"
                      : "Kỳ đối soát dự kiến"}
                  </strong>
                  <small>
                    Tháng {monthLabel(row.locked_month ?? row.settlement_month)}
                  </small>
                </div>
              </li>
            )}
          </ol>
        </div>
      </div>
      {!!available.length && (
        <form className="cl-edit" onSubmit={submit}>
          <strong>Cập nhật đơn</strong>
          <fieldset className="cl-toolbar mt-2" disabled={busy}>
            <label className="cl-field">
              Thao tác
              <AdminSelect
                required
                value={action}
                onValueChange={(value) =>
                  setAction(value as Action | "")
                }
              >
                <option value="">Chọn thao tác</option>
                {available.map((key) => (
                  <option key={key} value={key}>
                    {actions[key]}
                  </option>
                ))}
              </AdminSelect>
            </label>
            {(action === "ship" || action === "deliver") && (
              <label className="cl-field">
                Thời điểm thực tế (giờ Việt Nam)
                <input name="occurred" type="datetime-local" />
                <small>Để trống để dùng thời điểm hiện tại.</small>
              </label>
            )}
            {action === "rate" && (
              <label className="cl-field">
                Tỷ lệ (%)
                <input
                  name="rate"
                  type="number"
                  required
                  min={0}
                  max={100}
                  step={0.01}
                />
              </label>
            )}
            <label className="cl-field">
              Ghi chú
              <input name="note" maxLength={500} placeholder="Không bắt buộc" />
            </label>
            <button
              type="submit"
              className="cl-button"
              data-primary="true"
              disabled={!action || busy}
            >
              Lưu cập nhật
            </button>
          </fieldset>
        </form>
      )}
    </>
  );
}
