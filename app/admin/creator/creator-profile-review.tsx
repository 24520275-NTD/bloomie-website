"use client";

import { AdminSelect } from "./admin-ui";

import { useEffect, useState, type FormEvent } from "react";
import CreatorEvidence from "../../components/creator-evidence";
import type { createClient } from "../../lib/supabase-browser";

export default function CreatorProfileReview({
  applicationId,
  userId,
  applicationCreatedAt,
  applicationWithdrawnAt,
  supabase,
}: {
  applicationId: string;
  userId: string | null;
  applicationCreatedAt: string;
  applicationWithdrawnAt?: string | null;
  supabase: ReturnType<typeof createClient>;
}) {
  const [note, setNote] = useState("");
  const [reviews, setReviews] = useState<Record<string, { status: string; reason: string }>>({});
  const [evidenceDetails, setEvidenceDetails] = useState<
    Record<
      string,
      {
        file_type: string;
        uploaded_at: string | null;
        uploaded_by: string | null;
      }
    >
  >({});
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Đang tải ghi chú và xác minh…");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [notes, evidence, details] = await Promise.all([
          supabase
            .from("creator_internal_notes")
            .select("note")
            .eq("application_id", applicationId)
            .maybeSingle(),
          supabase
            .from("creator_evidence_reviews")
            .select("object_id,verification_status,rejection_reason")
            .eq("application_id", applicationId),
          supabase.rpc("list_creator_evidence_details", {
            p_application_id: applicationId,
          }),
        ]);

        if (notes.error || evidence.error) {
          throw new Error("Không tải được dữ liệu rà soát.");
        }

        if (!active) return;

        setNote(notes.data?.note ?? "");
        setReviews(
          Object.fromEntries(
            (evidence.data ?? []).map(({ object_id, verification_status, rejection_reason }) => [
              object_id,
              { status: verification_status, reason: rejection_reason },
            ]),
          ),
        );
        setEvidenceDetails(
          Object.fromEntries(
            (details.data ?? []).map(
              (item: {
                object_id: string;
                file_type: string;
                uploaded_at: string | null;
                uploaded_by: string | null;
              }) => [item.object_id, item],
            ),
          ),
        );
        setReady(true);
        setMessage("");
      } catch {
        if (active)
          setMessage("Chưa tải được ghi chú và xác minh. Hãy tải lại trang.");
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [applicationId, supabase]);

  async function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || busy) return;

    setBusy(true);
    setMessage("");

    try {
      const { error } = await supabase
        .from("creator_internal_notes")
        .upsert(
          { application_id: applicationId, note },
          { onConflict: "application_id" },
        );
      if (error) throw error;
      setMessage("Đã lưu ghi chú nội bộ.");
    } catch {
      setMessage("Chưa lưu được ghi chú. Nội dung bạn nhập vẫn còn trong ô.");
    } finally {
      setBusy(false);
    }
  }

  async function saveReview(objectId: string, status: string, reason: string) {
    if (!ready || busy) return;
    if (status === "rejected" && !reason) {
      setMessage("Hãy nhập lý do để Creator biết cần bổ sung gì.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { error } = await supabase.from("creator_evidence_reviews").upsert(
        {
          application_id: applicationId,
          object_id: objectId,
          verification_status: status,
          rejection_reason: status === "rejected" ? reason : "",
        },
        { onConflict: "application_id,object_id" },
      );
      if (error) throw error;
      setReviews((current) => ({ ...current, [objectId]: { status, reason: status === "rejected" ? reason : "" } }));
      setMessage("Đã lưu trạng thái xác minh.");
    } catch {
      setMessage("Chưa lưu được trạng thái xác minh. Hãy thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="mt-5 rounded-xl border border-green-200 bg-white p-4">
        <form onSubmit={saveNote} className="space-y-3">
          <label className="grid gap-2 font-semibold">
            Ghi chú nội bộ
            <textarea
              className="rounded-lg border border-green-200 p-3 font-normal"
              rows={4}
              maxLength={5000}
              value={note}
              disabled={!ready || busy}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <button
            type="submit"
            disabled={!ready || busy}
            className="rounded-lg bg-[#286347] px-4 py-2 text-white disabled:opacity-50"
          >
            Lưu ghi chú
          </button>
        </form>
        {message && (
          <p role="status" className="mt-3 text-sm">
            {message}
          </p>
        )}
      </section>

      <section className="mt-5 rounded-xl border border-green-200 bg-white p-4">
        <h2 className="mb-3 font-semibold">Minh chứng</h2>
        {userId ? (
          <CreatorEvidence
            userId={userId}
            applicationCreatedAt={applicationCreatedAt}
            applicationWithdrawnAt={applicationWithdrawnAt}
            renderReview={(objectId) => {
              const detail = evidenceDetails[objectId];

              return (
                <>
                  {detail ? (
                    <p className="mt-2 text-sm text-slate-700">
                      {detail.file_type}
                      {" · Ngày tải: "}
                      {detail.uploaded_at
                        ? new Date(detail.uploaded_at).toLocaleDateString(
                            "vi-VN",
                            {
                              timeZone: "Asia/Ho_Chi_Minh",
                            },
                          )
                        : "Chưa ghi nhận"}
                      {" · Người tải: "}
                      {detail.uploaded_by === userId
                        ? "Creator"
                        : detail.uploaded_by || "Chưa ghi nhận"}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-slate-600">
                      Chưa có thông tin tải tệp.
                    </p>
                  )}

                  <form className="mt-2 grid gap-2 text-sm" key={reviews[objectId]?.status} onSubmit={(event) => {
                    event.preventDefault();
                    const fields = new FormData(event.currentTarget);
                    void saveReview(objectId, String(fields.get("status")), String(fields.get("reason") ?? "").trim());
                  }}>
                  <label className="flex flex-wrap items-center gap-2">
                    Trạng thái xác minh
                    <AdminSelect
                      name="status"
                      defaultValue={reviews[objectId]?.status ?? "pending"}
                      disabled={!ready || busy}
                    >
                      <option value="pending">Chưa xác minh</option>
                      <option value="verified">Đã xác minh</option>
                      <option value="rejected">Không đạt</option>
                    </AdminSelect>
                  </label>
                  <label className="grid gap-1">Lý do nếu minh chứng không hợp lệ
                    <input name="reason" maxLength={1000} className="rounded-md border border-green-200 p-2" defaultValue={reviews[objectId]?.reason ?? ""} disabled={!ready || busy} />
                  </label>
                  <button className="w-fit rounded-lg bg-[#286347] px-3 py-2 text-white disabled:opacity-50" type="submit" disabled={!ready || busy}>Lưu xác minh</button>
                  </form>
                </>
              );
            }}
          />
        ) : (
          <p>Hồ sơ chưa gắn với tài khoản Creator để xem minh chứng.</p>
        )}
      </section>
    </>
  );
}
