"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { getCreatorReviewWindows } from "../../lib/creator-review-windows";
import type { createClient } from "../../lib/supabase-browser";

export default function CreatorReviewWindows({
  db,
}: {
  db: ReturnType<typeof createClient>;
}) {
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [applicationDays, setApplicationDays] = useState("");
  const [draftDays, setDraftDays] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    getCreatorReviewWindows(db)
      .then((windows) => {
        if (!active || !windows) return;
        setApplicationDays(String(windows.application_days ?? ""));
        setDraftDays(String(windows.draft_days ?? ""));
        setLoaded(true);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [db]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!loaded || pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await db.rpc("set_creator_review_windows", {
        p_application_days:
          applicationDays === "" ? null : Number(applicationDays),
        p_draft_days: draftDays === "" ? null : Number(draftDays),
      });
      if (error) throw error;
      setMessage("Đã lưu thời hạn xét duyệt.");
    } catch {
      setMessage("Chưa lưu được thời hạn. Hãy thử lại.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <details className="mt-5 rounded-2xl border border-[#dce4d9] bg-white p-4">
      <summary className="cursor-pointer font-semibold">
        Thời hạn xét duyệt Creator
      </summary>
      {loading ? (
        <p role="status" className="mt-2 text-sm">
          Đang tải thời hạn…
        </p>
      ) : !loaded ? (
        <p role="alert" className="mt-2 text-sm">
          Chưa tải được thời hạn. Hãy kiểm tra bản cập nhật cơ sở dữ liệu rồi
          tải lại trang.
        </p>
      ) : (
        <form className="mt-4 space-y-3" onSubmit={save}>
          <p className="text-sm text-[#52645a]">
            Nhập số ngày làm việc dự kiến hiển thị cho Creator. Có thể để trống
            từng mục.
          </p>
          <fieldset
            disabled={busy}
            className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
          >
            <label className="grid gap-1 text-sm font-medium">
              Xét hồ sơ
              <input
                type="number"
                min={1}
                max={365}
                step={1}
                value={applicationDays}
                onChange={(event) => setApplicationDays(event.target.value)}
                className="rounded-lg border border-[#dce4d9] px-3 py-2"
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Phản hồi bản nháp
              <input
                type="number"
                min={1}
                max={365}
                step={1}
                value={draftDays}
                onChange={(event) => setDraftDays(event.target.value)}
                className="rounded-lg border border-[#dce4d9] px-3 py-2"
              />
            </label>
            <button
              type="submit"
              className="rounded-full bg-[#245c45] px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Đang lưu…" : "Lưu thời hạn"}
            </button>
          </fieldset>
          {message && (
            <p role="status" className="text-sm">
              {message}
            </p>
          )}
        </form>
      )}
    </details>
  );
}
