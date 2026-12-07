"use client";

import { FileText, UploadCloud } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { createClient } from "../../lib/supabase-browser";

const documents = [
  {
    id: "qualification",
    title: "Bằng cấp, chứng chỉ",
    caption: "Dùng để đánh giá: trình độ chuyên môn",
  },
  {
    id: "channel",
    title: "Ảnh trang kênh hoặc trang thống kê kênh",
    caption: "Dùng để đánh giá: khán giả và lượt xem",
  },
  {
    id: "sample",
    title: "Video giới thiệu thử hoặc nội dung mẫu",
    caption: "Dùng để đánh giá: khả năng hướng dẫn, truyền tải",
  },
];
const extensions: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};
const statusText: Record<string, string> = {
  verified: "Hợp lệ",
  rejected: "Không hợp lệ",
  pending: "Chờ xác minh",
};
type Evidence = {
  id: string;
  name: string;
  metadata?: { size?: number } | null;
};
type Review = {
  object_id: string;
  verification_status: string;
  rejection_reason: string;
};

const evidencePrefix = /^[a-f0-9-]{36}--(?:(qualification|channel|sample)--)?/i;
const fileSize = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

export default function CreatorDocuments({
  db,
  userId,
  applicationId,
  applicationCreatedAt,
  editable,
  video,
  setVideo,
  onSaveVideo,
  busy,
  onUploadChange,
}: {
  db: ReturnType<typeof createClient>;
  userId: string;
  applicationId: string;
  applicationCreatedAt: string;
  editable: boolean;
  video: string;
  setVideo: (value: string) => void;
  onSaveVideo: () => void;
  busy: boolean;
  onUploadChange: (uploading: boolean) => void;
}) {
  const [files, setFiles] = useState<Evidence[]>([]);
  const [reviews, setReviews] = useState<Record<string, Review>>({});
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState("");
  const processing = useRef(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<{ name: string; url: string } | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      db.storage
        .from("creator-evidence")
        .list(userId, {
          limit: 100,
          sortBy: { column: "created_at", order: "desc" },
        }),
      db
        .from("creator_evidence_reviews")
        .select("object_id,verification_status,rejection_reason")
        .eq("application_id", applicationId),
    ])
      .then(([storage, review]) => {
        if (!active) return;
        setLoading(false);
        if (storage.error || review.error)
          setMessage(
            "Chưa tải được đầy đủ minh chứng. Bạn có thể tải lại trang.",
          );
        setFiles(
          (storage.data ?? [])
            .filter((file) => file.created_at !== null && Date.parse(file.created_at) >= Date.parse(applicationCreatedAt))
            .flatMap((file) =>
            file.id
              ? [{ id: file.id, name: file.name, metadata: file.metadata }]
              : [],
          ),
        );
        setReviews(
          Object.fromEntries(
            (review.data ?? []).map((row) => [row.object_id, row]),
          ),
        );
      })
      .catch(() => {
        if (active) {
          setLoading(false);
          setMessage("Chưa tải được minh chứng.");
        }
      });
    return () => {
      active = false;
    };
  }, [db, userId, applicationId, applicationCreatedAt]);

  async function upload(list: FileList, category: string) {
    if (!editable || busy || loading || processing.current || !list.length)
      return;
    const batch = Array.from(list);
    if (
      batch.some(
        (file) =>
          !extensions[file.type] ||
          file.size === 0 ||
          file.size > 10 * 1024 * 1024,
      )
    ) {
      setMessage("Mỗi tệp phải là PDF, JPG hoặc PNG và không quá 10 MB.");
      return;
    }
    if (files.length + batch.length > 100) {
      setMessage("Hồ sơ đã đạt giới hạn 100 tệp.");
      return;
    }
    processing.current = true;
    setUploading(true);
    onUploadChange(true);
    setMessage("");
    let saved = 0;
    try {
      for (const file of batch) {
        const basename = file.name
          .replace(/\.[^.]+$/, "")
          .replace(/[^a-zA-Z0-9_-]/g, "-")
          .slice(0, 64);
        const name = `${crypto.randomUUID()}--${category}--${basename || "minh-chung"}.${extensions[file.type]}`;
        const { data, error } = await db.storage
          .from("creator-evidence")
          .upload(`${userId}/${name}`, file, {
            contentType: file.type,
            upsert: false,
          });
        if (error) throw error;
        setFiles((current) => [
          { id: data.id, name, metadata: { size: file.size } },
          ...current,
        ]);
        saved++;
      }
      setMessage(`Đã tải ${saved} tệp minh chứng.`);
    } catch {
      setMessage(
        `Đã tải ${saved}/${batch.length} tệp. Hãy thử lại với các tệp còn lại.`,
      );
    } finally {
      processing.current = false;
      setUploading(false);
      onUploadChange(false);
    }
  }

  async function open(file: Evidence) {
    const { data, error } = await db.storage
      .from("creator-evidence")
      .createSignedUrl(`${userId}/${file.name}`, 300);
    if (error || !data?.signedUrl) {
      setMessage("Chưa mở được tệp minh chứng.");
      return;
    }
    setPreview({
      name: file.name.replace(evidencePrefix, ""),
      url: data.signedUrl,
    });
  }

  function fileList(list: Evidence[]) {
    return (
      <ul>
        {list.map((file) => {
          const review = reviews[file.id];
          const status = review?.verification_status ?? "pending";
          return (
            <li key={file.id} className="cr-file">
              <div className="cr-spread">
                <button type="button" onClick={() => void open(file)}>
                  <FileText className="inline" size={15} />{" "}
                  {file.name.replace(evidencePrefix, "")}
                </button>
                <span className="cr-status" data-status={status}>
                  {statusText[status]}
                </span>
              </div>
              {!!file.metadata?.size && (
                <small>
                  {file.metadata.size >= 1024 * 1024
                    ? `${fileSize.format(file.metadata.size / 1024 / 1024)} MB`
                    : `${fileSize.format(file.metadata.size / 1024)} KB`}
                </small>
              )}
              {status === "rejected" && review.rejection_reason && (
                <p className="cr-error">Lý do: {review.rejection_reason}</p>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  const legacy = files.filter((file) => !evidencePrefix.exec(file.name)?.[1]);
  return (
    <section className="min-w-0">
      <h2>Tài liệu minh chứng</h2>
      <p className="mt-1">
        Không bắt buộc. Nhận PDF, JPG, PNG, tối đa 10 MB mỗi tệp.
      </p>
      {loading && <p role="status">Đang tải minh chứng…</p>}
      <div className="cr-evidence">
        {documents.map(({ id, title, caption }, index) => {
          const matching = files.filter(
            (file) => evidencePrefix.exec(file.name)?.[1] === id,
          );
          const hasVideo = id === "sample" && Boolean(video.trim());
          const status = matching.some(
            (file) => reviews[file.id]?.verification_status === "verified",
          )
            ? "verified"
            : matching.length &&
                matching.every(
                  (file) =>
                    reviews[file.id]?.verification_status === "rejected",
                )
              ? "rejected"
              : matching.length || hasVideo
                ? "pending"
                : "";
          return (
            <article key={id} data-status={status}>
              <div className="cr-spread">
                <h3>
                  {index + 1}. {title}
                </h3>
                <span className="cr-status" data-status={status}>
                  {statusText[status] ?? "Chưa tải"}
                </span>
              </div>
              <p className="mt-1 text-sm">{caption}</p>
              {matching.length > 0 && fileList(matching)}
              {id === "qualification" && (
                <small className="block">
                  Nhớ che số hiệu văn bằng và ngày sinh trước khi tải lên.
                </small>
              )}
              {editable && (
                <label
                  className={
                    matching.length
                      ? "cr-secondary cr-upload-inline"
                      : "cr-drop"
                  }
                  data-over={dragging === id}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(id);
                  }}
                  onDragLeave={() => setDragging("")}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragging("");
                    void upload(event.dataTransfer.files, id);
                  }}
                >
                  {matching.length ? (
                    <strong>
                      {status === "rejected" ? "Tải tệp khác" : "Tải thêm tệp"}
                    </strong>
                  ) : (
                    <>
                      <UploadCloud size={21} />
                      <span>Kéo thả tệp vào đây hoặc</span>
                      <strong className="cr-secondary">Chọn tệp từ máy</strong>
                      <small>Chọn được nhiều tệp cùng lúc</small>
                    </>
                  )}
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png"
                    aria-label={`Tải ${title}`}
                    disabled={uploading || busy || loading}
                    onChange={(event) => {
                      if (event.target.files)
                        void upload(event.target.files, id);
                      event.target.value = "";
                    }}
                  />
                </label>
              )}
              {id === "sample" &&
                (editable ? (
                  <div className="cr-actions">
                    <label className="cr-field grow">
                      <span>Hoặc dán link video</span>
                      <input
                        type="url"
                        placeholder="https://"
                        maxLength={1000}
                        value={video}
                        onChange={(event) => setVideo(event.target.value)}
                        disabled={busy}
                      />
                    </label>
                    <button
                      className="cr-secondary self-end"
                      type="button"
                      disabled={busy || uploading}
                      onClick={onSaveVideo}
                    >
                      Lưu link
                    </button>
                  </div>
                ) : (
                  hasVideo && (
                    <a
                      className="underline"
                      href={video}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Xem video minh chứng
                    </a>
                  )
                ))}
            </article>
          );
        })}
        {!!legacy.length && (
          <article>
            <h3>Minh chứng đã tải trước đây</h3>
            {fileList(legacy)}
          </article>
        )}
      </div>
      {preview && (
        <div role="status" className="cr-notice mt-3">
          <a
            className="underline"
            href={preview.url}
            target="_blank"
            rel="noreferrer"
          >
            Mở {preview.name} trong tab mới
          </a>
          <button
            type="button"
            className="ml-3 underline"
            onClick={() => setPreview(null)}
          >
            Đóng
          </button>
        </div>
      )}
      {(uploading || message) && (
        <p role="status" className="mt-3">
          {uploading ? "Đang tải minh chứng…" : message}
        </p>
      )}
    </section>
  );
}
