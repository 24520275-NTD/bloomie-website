"use client";

import { Copy, Download, Send } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { createClient } from "../../lib/supabase-browser";
import { httpsUrl } from "./creator-fields";

type Workspace = {
  code: string;
  group: string | null;
  rate: number | null;
  fee: number | null;
  clicks: number;
  orders: number;
  revenue: number;
  commission: number | null;
  latest: { code: string; amount: number; commission: number | null }[];
};
type Draft = { id: string; url: string; status: string; feedback: string };
const money = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});
const number = new Intl.NumberFormat("vi-VN");
const draftStatus: Record<string, string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  changes_requested: "Cần chỉnh sửa",
};
const brief = [
  {
    title: "Nội dung nên tập trung",
    items: [
      "Giải thích vì sao hoạt động giúp trẻ phát triển.",
      "Hướng dẫn phụ huynh cách chơi cùng con.",
      "Nhận xét bộ học liệu hợp với độ tuổi, mức độ nào.",
    ],
  },
  {
    title: "Bắt buộc",
    items: [
      "Gắn nhãn nội dung hợp tác.",
      "Kèm mã hoặc link giới thiệu.",
      "Có sự đồng ý của cha mẹ khi quay trẻ.",
      "Gửi bản nháp để Bloomie duyệt trước khi đăng.",
    ],
  },
  {
    title: "Không được",
    items: [
      "Nói sản phẩm chữa chậm nói hay thay thế chuyên gia.",
      "Để lộ tên, trường, mặt rõ của trẻ khi chưa được phép.",
      "Hứa hẹn kết quả trong thời gian cụ thể.",
    ],
  },
];
const thisMonth = () =>
  new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());

export default function CreatorPartner({
  db,
  applicationId,
  draftDays,
  sampleAddress,
}: {
  db: ReturnType<typeof createClient>;
  applicationId: string;
  draftDays?: number | null;
  sampleAddress?: string;
}) {
  const [month, setMonth] = useState(thisMonth);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [draftUrl, setDraftUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [statsError, setStatsError] = useState(false);
  const [draftsError, setDraftsError] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    db.rpc("get_creator_partner_workspace", { p_month: month + "-01" }).then(
      ({ data, error }) => {
        if (!active) return;
        setStatsError(Boolean(error || !data));
        setWorkspace(data);
      },
    );
    return () => {
      active = false;
    };
  }, [db, month]);

  useEffect(() => {
    let active = true;
    db.from("creator_content_drafts")
      .select("id,url,status,feedback")
      .eq("application_id", applicationId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        setDraftsError(Boolean(error));
        setDrafts(data ?? []);
      });
    return () => {
      active = false;
    };
  }, [db, applicationId, refresh]);

  async function copy(value: string, kind: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage(`Đã sao chép ${kind}.`);
    } catch {
      setMessage(`Bạn có thể chọn và sao chép ${kind} trong ô bên trên.`);
    }
  }

  async function submitDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const url = httpsUrl(draftUrl.trim());
    if (!url) {
      setMessage("Đường dẫn bản nháp cần bắt đầu bằng https://.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await db
        .from("creator_content_drafts")
        .insert({ application_id: applicationId, url: url.href });
      if (error) throw error;
      setDraftUrl("");
      setRefresh((value) => value + 1);
      setMessage("Đã gửi bản nháp cho Bloomie.");
    } catch {
      setMessage("Chưa gửi được bản nháp. Bạn hãy thử lại.");
    } finally {
      setBusy(false);
    }
  }

  const link = workspace
    ? new URL("/?ref=" + workspace.code, window.location.origin).href
    : "";
  return (
    <div className="cr-stack">
      <section className="cr-card cr-approved-header cr-grid">
        <div>
          <h2>Chào mừng bạn đến với cộng đồng Creator Bloomie</h2>
          <p className="mt-2">
            {workspace?.group && `Bạn thuộc nhóm ${workspace.group}. `}
            {sampleAddress
              ? "Bloomie sẽ gửi bộ học liệu mẫu đến địa chỉ bạn đã cung cấp."
              : "Bloomie sẽ liên hệ để gửi bộ học liệu mẫu."}
          </p>
          {sampleAddress && (
            <p className="mt-2 wrap-break-word">
              <strong>Địa chỉ nhận bộ mẫu</strong>
              <br />
              {sampleAddress}
            </p>
          )}
        </div>
        <div className="cr-terms">
          <p>Hình thức hoa hồng</p>
          <strong>
            {workspace?.rate != null && workspace.fee != null
              ? `Phí hợp tác ${money.format(workspace.fee)} + ${number.format(workspace.rate / 100)}% doanh thu thuần mỗi đơn hợp lệ.`
              : "Bloomie chưa cập nhật điều khoản hoa hồng."}
          </strong>
        </div>
      </section>
      <div className="cr-grid cr-two">
        <section className="cr-card">
          <h2>Mã và link giới thiệu</h2>
          {workspace ? (
            <>
              <p className="mt-3">Mã giới thiệu (Creator Code)</p>
              <div className="cr-copy cr-copy-code">
                <code>{workspace.code}</code>
                <button
                  className="cr-secondary"
                  type="button"
                  onClick={() => void copy(workspace.code, "mã")}
                >
                  <Copy size={15} /> Sao chép mã
                </button>
              </div>
              <p>Link giới thiệu (Affiliate Link)</p>
              <div className="cr-copy">
                <code>{link}</code>
                <button
                  className="cr-secondary"
                  type="button"
                  onClick={() => void copy(link, "link")}
                >
                  <Copy size={15} /> Sao chép link
                </button>
              </div>
              <p className="cr-affiliate-help">
                Đơn được tính khi khách nhập mã ở bước thanh toán hoặc mua qua
                link trong vòng 7 ngày. Mỗi đơn chỉ tính cho một Creator.
              </p>
            </>
          ) : (
            <p className="mt-3" role="status">
              {statsError
                ? "Chưa tải được mã giới thiệu."
                : "Đang tải mã giới thiệu…"}
            </p>
          )}
        </section>
        <section className="cr-card">
          <div className="cr-spread">
            <h2>Hiệu quả của bạn</h2>
            <label className="cr-field">
              <input
                aria-label="Tháng thống kê"
                type="month"
                value={month}
                max={thisMonth()}
                onChange={(event) => {
                  if (event.target.value) {
                    setWorkspace(null);
                    setMonth(event.target.value);
                  }
                }}
              />
            </label>
          </div>
          {workspace && (
            <div className="cr-grid cr-two mt-3">
              {[
                ["Lượt click", number.format(workspace.clicks)],
                ["Đơn hợp lệ", number.format(workspace.orders)],
                ["Doanh thu tính hoa hồng", money.format(workspace.revenue)],
                [
                  "Hoa hồng tạm tính",
                  workspace.commission == null
                    ? "Chưa có mức áp dụng"
                    : money.format(workspace.commission),
                ],
              ].map(([title, value]) => (
                <div className="cr-stat" key={title}>
                  <p>{title}</p>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3">
            {workspace?.orders === 0
              ? "Chưa có đơn hợp lệ trong tháng này. "
              : ""}
            Các đơn hủy hoặc hoàn trả không được tính hoa hồng.
          </p>
          {!!workspace?.latest.length && (
            <details className="mt-3">
              <summary>Xem đơn hợp lệ</summary>
              <ul className="mt-2 grid gap-1">
                {workspace.latest.map((order) => (
                  <li className="cr-file" key={order.code}>
                    #{order.code} · {money.format(order.amount)} ·{" "}
                    {order.commission == null
                      ? "Chưa có mức hoa hồng"
                      : money.format(order.commission)}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      </div>
      <section className="cr-card cr-brief">
        <div className="cr-spread">
          <div>
            <h2>Content Brief của bạn</h2>
            {workspace?.group && <p className="mt-1">Nhóm {workspace.group}</p>}
          </div>
          <a
            className="cr-secondary"
            href="/creator-content-brief.pdf"
            download
          >
            <Download size={16} /> Tải brief (PDF)
          </a>
        </div>
        <div className="cr-grid cr-three mt-4">
          {brief.map(({ title, items }) => (
            <div className="cr-stat" key={title}>
              <h3>{title}</h3>
              <ul>
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <form className="cr-actions" onSubmit={submitDraft}>
          <label className="cr-field min-w-52 grow">
            <span>Link bản nháp để duyệt</span>
            <input
              type="url"
              required
              maxLength={1000}
              placeholder="https://"
              value={draftUrl}
              onChange={(event) => setDraftUrl(event.target.value)}
            />
          </label>
          <button className="cr-primary self-end" type="submit" disabled={busy}>
            <Send size={16} /> {busy ? "Đang gửi…" : "Gửi bản nháp để duyệt"}
          </button>
        </form>
        <p className="mt-3 text-sm">
          {draftDays == null
            ? "Bloomie sẽ phản hồi bản nháp tại đây."
            : `Bloomie phản hồi bản nháp trong khoảng ${draftDays} ngày làm việc.`}
        </p>
        {draftsError && (
          <p className="cr-error">Chưa tải được danh sách bản nháp.</p>
        )}
        {!!drafts.length && (
          <ul className="mt-4 grid gap-2">
            {drafts.map((draft) => (
              <li key={draft.id} className="cr-file">
                <div className="cr-spread">
                  <a
                    className="underline"
                    href={draft.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Xem bản nháp
                  </a>
                  <span className="cr-status" data-status={draft.status}>
                    {draftStatus[draft.status]}
                  </span>
                </div>
                {draft.feedback && <p>{draft.feedback}</p>}
              </li>
            ))}
          </ul>
        )}
        {message && (
          <p role="status" className="mt-3">
            {message}
          </p>
        )}
      </section>
    </div>
  );
}
