"use client";

import { AdminSelect } from "./admin-ui";

import { useEffect, useState, type FormEvent } from "react";
import type { createClient } from "../../lib/supabase-browser";

type Draft = { id: string; url: string; status: string; feedback: string };
const input = "w-full rounded-lg border border-green-200 bg-white p-2";
const button =
  "rounded-lg bg-[#286347] px-4 py-2 text-white disabled:opacity-50";

function DraftReview({
  draft,
  db,
}: {
  draft: Draft;
  db: ReturnType<typeof createClient>;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const { error } = await db
        .from("creator_content_drafts")
        .update({
          status: fields.get("status"),
          feedback: String(fields.get("feedback") ?? "").trim(),
        })
        .eq("id", draft.id);
      setMessage(
        error ? "Chưa lưu được kết quả." : "Đã lưu kết quả duyệt bản nháp.",
      );
    } catch {
      setMessage("Chưa lưu được kết quả.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={save}
      className="mt-3 space-y-2 rounded-lg border border-green-100 p-3"
    >
      <a
        href={draft.url}
        target="_blank"
        rel="noreferrer"
        className="break-all underline"
      >
        {draft.url}
      </a>
      <label className="grid gap-1">
        Trạng thái
        <AdminSelect name="status" defaultValue={draft.status}>
          <option value="pending">Chờ duyệt</option>
          <option value="approved">Đã duyệt</option>
          <option value="changes_requested">Cần chỉnh sửa</option>
        </AdminSelect>
      </label>
      <label className="grid gap-1">
        Phản hồi cho Creator
        <textarea
          name="feedback"
          rows={2}
          maxLength={2000}
          defaultValue={draft.feedback}
          className={input}
        />
      </label>
      <button type="submit" disabled={busy} className={button}>
        Lưu kết quả duyệt
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}

export default function CreatorPartnership({
  db,
  applicationId,
  group,
  rate,
  fee,
  code,
}: {
  db: ReturnType<typeof createClient>;
  applicationId: string;
  group?: string | null;
  rate?: number | null;
  fee?: number | null;
  code?: string | null;
}) {
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    db.from("creator_content_drafts")
      .select("id,url,status,feedback")
      .eq("application_id", applicationId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (active) {
          setDrafts(data ?? []);
          setFailed(Boolean(error));
        }
      });
    return () => {
      active = false;
    };
  }, [db, applicationId]);

  async function setTerms(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const { error } = await db.rpc("set_creator_partnership", {
        p_application_id: applicationId,
        p_group: String(form.get("group") ?? "").trim(),
        p_rate_bps: Math.round(Number(form.get("rate")) * 100),
        p_fee_vnd: Number(form.get("fee")),
        p_code: String(form.get("code") ?? "").trim() || null,
      });
      setMessage(
        error
          ? "Chưa lưu được điều khoản. Kiểm tra mã trùng và các giá trị đã nhập."
          : "Đã lưu điều khoản hợp tác.",
      );
    } catch {
      setMessage("Chưa lưu được điều khoản.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-5 space-y-4">
      <section className="rounded-xl border border-green-200 bg-white p-4">
        <h2 className="font-semibold">Điều khoản hợp tác</h2>
        <form onSubmit={setTerms} className="mt-3 space-y-3">
          <label className="grid gap-1">
            Nhóm Creator
            <input
              name="group"
              required
              maxLength={100}
              defaultValue={group ?? ""}
              className={input}
              placeholder="Chuyên gia giáo dục / Giáo viên"
            />
          </label>
          <label className="grid gap-1">
            Mã giới thiệu tùy chọn
            <input
              name="code"
              pattern="[A-Za-z0-9]{3,20}"
              maxLength={20}
              defaultValue={code ?? ""}
              className={input}
              placeholder="Ví dụ COLAN"
            />
            <span className="text-sm font-normal text-[#4a5568]">
              Bloomie tự cấp mã khi duyệt hồ sơ. Để trống khi lưu sẽ giữ mã đã có của hồ sơ được duyệt.
            </span>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1">
              Hoa hồng (%)
              <input
                name="rate"
                type="number"
                min={0}
                max={100}
                step="0.01"
                defaultValue={rate == null ? undefined : rate / 100}
                required
                className={input}
              />
            </label>
            <label className="grid gap-1">
              Phí hợp tác (đồng)
              <input
                name="fee"
                type="number"
                min={0}
                max={2147483647}
                step={1}
                defaultValue={fee ?? undefined}
                required
                className={input}
              />
            </label>
          </div>
          <button type="submit" className={button} disabled={busy}>
            Lưu điều khoản
          </button>
          {message && <p role="status">{message}</p>}
        </form>
      </section>
      <section className="rounded-xl border border-green-200 bg-white p-4">
        <h2 className="font-semibold">Bản nháp nội dung</h2>
        {drafts?.map((draft) => (
          <DraftReview key={draft.id} draft={draft} db={db} />
        ))}
        {!drafts?.length && (
          <p className="mt-2">
            {failed
              ? "Chưa tải được bản nháp."
              : drafts
                ? "Chưa có bản nháp."
                : "Đang tải…"}
          </p>
        )}
      </section>
    </div>
  );
}
