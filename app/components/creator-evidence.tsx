"use client";

import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { createClient } from "../lib/supabase-browser";
import type { ReactNode } from "react";

const extensions: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export default function CreatorEvidence({
  userId,
  applicationCreatedAt,
  applicationWithdrawnAt,
  canUpload = false,
  renderReview,
  onEvidenceChange,
}: {
  userId: string;
  applicationCreatedAt: string;
  applicationWithdrawnAt?: string | null;
  canUpload?: boolean;
  renderReview?: (objectId: string) => ReactNode;
  onEvidenceChange?: (hasEvidence: boolean) => void;
}) {
  const [supabase] = useState(() => createClient());
  const [files, setFiles] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<{
    name: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const { data, error } = await supabase.storage
          .from("creator-evidence")
          .list(userId, {
            limit: 100,
            sortBy: { column: "created_at", order: "desc" },
          });

        if (error) throw error;
        if (active) {
          setFiles(
            (data ?? [])
              .filter((file) => {
                const created = Date.parse(file.created_at ?? "");
                return created >= Date.parse(applicationCreatedAt) &&
                  (!applicationWithdrawnAt || created < Date.parse(applicationWithdrawnAt));
              })
              .flatMap((file) =>
              file.id ? [{ id: file.id, name: file.name }] : [],
            ),
          );
        }
      } catch {
        if (active) setMessage("Chưa tải được danh sách minh chứng.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [supabase, userId, applicationCreatedAt, applicationWithdrawnAt]);

  useEffect(() => {
    if (!loading) onEvidenceChange?.(files.length > 0);
  }, [files.length, loading, onEvidenceChange]);

  async function upload(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("evidence");

    if (!(file instanceof File) || file.size === 0) {
      setMessage("Bạn chưa chọn tệp.");
      return;
    }

    const extension = extensions[file.type];
    if (!extension || file.size > 10 * 1024 * 1024) {
      setMessage("Hãy chọn tệp PDF, JPG hoặc PNG, tối đa 10 MB.");
      return;
    }

    const baseName = file.name
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 80);
    const name = `${crypto.randomUUID()}--${baseName || "minh-chung"}.${extension}`;

    setBusy(true);
    setMessage("");
    try {
      const { data, error } = await supabase.storage
        .from("creator-evidence")
        .upload(`${userId}/${name}`, file, {
          contentType: file.type,
          upsert: false,
        });

      if (error) throw error;
      setFiles((current) => [{ id: data.id, name }, ...current].slice(0, 100));
      form.reset();
      setMessage("Đã tải minh chứng lên.");
    } catch (error) {
      const detail = error instanceof Error ? ` ${error.message}` : "";
      setMessage(`Chưa tải được tệp.${detail}`);
    } finally {
      setBusy(false);
    }
  }
  async function openPreview(name: string) {
    setBusy(true);
    setMessage("");
    setPreview(null);

    try {
      const { data, error } = await supabase.storage
        .from("creator-evidence")
        .createSignedUrl(`${userId}/${name}`, 300);

      if (error || !data?.signedUrl) {
        setMessage("Chưa mở được minh chứng. Bạn hãy thử lại.");
        return;
      }

      setPreview({
        name: name.replace(/^[a-f0-9-]{36}--/, ""),
        url: data.signedUrl,
      });
    } catch {
      setMessage("Chưa mở được minh chứng. Bạn hãy thử lại.");
    } finally {
      setBusy(false);
    }
  }
  async function download(name: string) {
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = await supabase.storage
        .from("creator-evidence")
        .download(`${userId}/${name}`);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = name.replace(/^[a-f0-9-]{36}--/, "");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setMessage("Chưa tải xuống được minh chứng.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-5 space-y-3 rounded-xl bg-[#f5f8f1] p-4">
      <h3 className="font-semibold">Tài liệu minh chứng</h3>

      {canUpload && (
        <form onSubmit={upload} className="space-y-3">
          <p className="text-sm text-[#526d5f]">
            Tải tài liệu định dạng PDF, JPG hoặc PNG, tối đa 10 MB mỗi tệp.
          </p>

          <label className="block rounded-2xl border border-dashed border-[#b9cdb1] bg-[#f7faf4] px-4 py-6 text-center">
            <span className="block text-sm font-semibold text-[#24543f]">
              Chọn tệp từ thiết bị
            </span>
            <input
              name="evidence"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              required
              disabled={busy}
              className="mx-auto mt-3 block w-full max-w-xs text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#e8f1dd] file:px-4 file:py-2 file:font-semibold file:text-[#24543f]"
            />
          </label>

          <button
            type="submit"
            disabled={busy || loading}
            className="w-full rounded-full bg-[#24543f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1b4433] disabled:opacity-50"
          >
            {busy ? "Đang xử lý…" : "Gửi minh chứng bổ sung →"}
          </button>
        </form>
      )}

      {loading && <p className="text-sm">Đang tải danh sách…</p>}
      {!loading && files.length === 0 && !message && (
        <p className="text-sm">Chưa có minh chứng.</p>
      )}

      <ul className="space-y-2">
        {files.map(({ id, name }) => (
          <li key={id} className="rounded-lg border bg-white p-3">
            <p className="break-all text-sm">
              {name.replace(/^[a-f0-9-]{36}--/, "")}
            </p>
            {renderReview?.(id)}
            <div className="mt-2 flex flex-wrap gap-4 text-sm">
              <button
                type="button"
                disabled={busy}
                onClick={() => void openPreview(name)}
                className="font-semibold text-[#286347] underline disabled:opacity-50"
              >
                Xem trực tiếp
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void download(name)}
                className="text-slate-600 underline disabled:opacity-50"
              >
                Tải xuống
              </button>
            </div>
          </li>
        ))}
      </ul>

      {preview && (
        <div className="space-y-3 rounded-xl border bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="break-all text-sm font-semibold">{preview.name}</p>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="text-sm underline"
            >
              Đóng xem trước
            </button>
          </div>

          {preview.name.toLowerCase().endsWith(".pdf") ? (
            <iframe
              src={preview.url}
              title={`Xem PDF ${preview.name}`}
              className="h-[65vh] w-full rounded-lg border"
            />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={preview.url}
              alt={preview.name}
              className="mx-auto max-h-[65vh] max-w-full object-contain"
            />
          )}

          <a
            href={preview.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-sm text-[#286347] underline"
          >
            Mở trong tab mới
          </a>
        </div>
      )}

      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
