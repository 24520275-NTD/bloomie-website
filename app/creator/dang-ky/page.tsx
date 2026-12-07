"use client";

import { ArrowLeft, ArrowRight, Check, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient, hasSupabaseConfig } from "../../lib/supabase-browser";
import {
  getCreatorReviewWindows,
  type ReviewWindows,
} from "../../lib/creator-review-windows";
import CreatorDocuments from "./creator-documents";
import {
  dateTime,
  httpsUrl,
  profileCode,
  stages,
  statusLabels,
  type Application,
} from "./creator-fields";
import CreatorForm, { CreatorIntro } from "./creator-form";
import CreatorPartner from "./creator-partner";
import "./creator.css";

function Progress({
  status,
  reviewDays,
}: {
  status: string;
  reviewDays?: number | null;
}) {
  const current = status === "pending" ? 1 : status === "reviewing" ? 2 : 3;
  return (
    <ol className="cr-steps" aria-label="Tiến trình hồ sơ">
      {stages.map((stage, index) => (
        <li
          className="cr-step"
          key={stage}
          data-reached={index <= current}
          data-passed={index < current}
          aria-current={index === current ? "step" : undefined}
        >
          <span>
            {index < current || status === "approved" ? (
              <Check size={16} />
            ) : (
              index + 1
            )}
          </span>
          <strong>{stage}</strong>
          {status !== "approved" && (
            <small>
              {index < current
                ? "Đã xong"
                : index === current
                  ? "Bạn đang ở đây"
                  : index === 3
                    ? "Qua email và tại đây"
                    : reviewDays == null
                      ? "Bloomie sẽ thông báo"
                      : `Khoảng ${reviewDays} ngày làm việc`}
              {index === current && index === 2 && reviewDays != null && (
                <span className="block">Khoảng {reviewDays} ngày làm việc</span>
              )}
            </small>
          )}
        </li>
      ))}
    </ol>
  );
}

export default function CreatorRegistrationPage() {
  const router = useRouter();
  const [db] = useState(() => (hasSupabaseConfig ? createClient() : null));
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [application, setApplication] = useState<
    (Application & { evidence_video_url?: string | null }) | null
  >(null);
  const [loading, setLoading] = useState(Boolean(db));
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmWithdrawal, setConfirmWithdrawal] = useState(false);
  const inFlight = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"status" | "alert">("status");
  const [receipt, setReceipt] = useState(false);
  const [video, setVideo] = useState("");
  const [reviewWindows, setReviewWindows] = useState<ReviewWindows | null>(
    null,
  );

  useEffect(() => {
    if (!db) return;
    let active = true;
    void getCreatorReviewWindows(db)
      .then((windows) => {
        if (active) setReviewWindows(windows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [db]);

  useEffect(() => {
    if (!db) return;
    let active = true;
    async function load() {
      if (!db) return;
      try {
        const {
          data: { user },
        } = await db.auth.getUser();
        if (!active || !user) return;
        setUser(user);
        const result = await db
          .from("creator_applications")
          .select("*")
          .eq("user_id", user.id)
          .neq("status", "withdrawn")
          .maybeSingle();
        if (result.error) throw result.error;
        if (active) {
          setApplication(result.data);
          setVideo(result.data?.evidence_video_url ?? "");
          let lookup: string | null = null;
          try {
            lookup = sessionStorage.getItem("bloomie-creator-lookup");
            sessionStorage.removeItem("bloomie-creator-lookup");
          } catch {
            /* The signed-in profile is still available. */
          }
          if (lookup) {
            const [code, email] = JSON.parse(lookup) as [string, string];
            if (
              !result.data ||
              profileCode(result.data.id).slice(1) !== code ||
              result.data.contact_email.toLowerCase() !== email
            ) {
              setMessageType("alert");
              setMessage("Mã và email không khớp với hồ sơ của tài khoản này.");
            } else {
              setMessage("Đã mở hồ sơ.");
            }
          }
        }
      } catch {
        if (active) {
          setFailed(true);
          setMessageType("alert");
          setMessage("Chưa tải được hồ sơ. Hãy tải lại trang.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [db]);

  function notify(text: string, type: "status" | "alert" = "status") {
    setMessageType(type);
    setMessage(text);
  }

  async function save(payload: Record<string, unknown>) {
    if (!db || !user || inFlight.current || failed) {
      notify(
        db
          ? "Hãy đăng nhập để gửi hồ sơ."
          : "Trang chưa kết nối được với dịch vụ đăng ký.",
        "alert",
      );
      return;
    }
    inFlight.current = true;
    setBusy(true);
    notify("");
    try {
      const { data: id, error } = await db.rpc("save_creator_registration", {
        p_application: payload,
      });
      if (error) throw error;
      const { data, error: loadError } = await db
        .from("creator_applications")
        .select("*")
        .eq("id", id)
        .single();
      if (loadError) {
        setFailed(true);
        notify(
          "Thông tin đã được lưu. Hãy tải lại trang để mở hồ sơ.",
          "alert",
        );
        return;
      }
      if (!application) setReceipt(true);
      else notify("Đã lưu thông tin hồ sơ.");
      setApplication(data);
      setVideo(data.evidence_video_url ?? "");
      setEditing(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      const problem = error as { code?: string; message?: string };
      notify(
        problem.code === "P0001"
          ? (problem.message ?? "Hãy kiểm tra thông tin đã nhập.")
          : problem.code === "23505"
            ? "Tài khoản đã có hồ sơ. Hãy tải lại trang."
            : "Chưa lưu được hồ sơ. Hãy thử lại.",
        "alert",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function saveEvidence(submit: boolean) {
    if (!db || !application || inFlight.current || uploading) return;
    const url = video.trim() ? httpsUrl(video.trim()) : null;
    if (video.trim() && !url) {
      notify("Link video cần bắt đầu bằng https://.", "alert");
      return;
    }
    inFlight.current = true;
    setBusy(true);
    notify("");
    try {
      const { error } = await db.rpc("update_creator_evidence", {
        p_video_url: url?.href ?? null,
        p_submit: submit,
      });
      if (error) throw error;
      setApplication({
        ...application,
        evidence_video_url: url?.href ?? null,
        status: submit ? "reviewing" : application.status,
      });
      setVideo(url?.href ?? "");
      notify(
        submit
          ? "Hồ sơ đã được gửi để Bloomie xét duyệt."
          : "Đã lưu link video minh chứng.",
      );
      if (submit) window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      notify(
        "Chưa cập nhật được hồ sơ. Hãy tải lại trang để kiểm tra trạng thái.",
        "alert",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function withdraw() {
    if (!db || !application || inFlight.current || uploading) return;
    inFlight.current = true;
    setBusy(true);
    notify("");
    try {
      const { error } = await db.rpc("withdraw_creator_application", {
        p_application_id: application.id,
      });
      if (error) throw error;
      setApplication(null);
      setVideo("");
      setEditing(false);
      setConfirmWithdrawal(false);
      setReceipt(false);
      notify("Đã rút hồ sơ. Mã giới thiệu cũ ngừng hoạt động. Bạn có thể đăng ký lại.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      const problem = error as { code?: string };
      notify(
        problem.code === "P0001"
          ? "Hồ sơ không còn hiệu lực. Hãy tải lại trang để kiểm tra."
          : "Chưa rút được hồ sơ. Hãy thử lại.",
        "alert",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function findProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const code = String(form.get("code") ?? "")
      .trim()
      .replace(/^#/, "")
      .toUpperCase();
    const email = String(form.get("email") ?? "")
      .trim()
      .toLowerCase();
    if (!user) {
      try {
        sessionStorage.setItem(
          "bloomie-creator-lookup",
          JSON.stringify([code, email]),
        );
      } catch {
        /* Login still works without browser storage. */
      }
      router.push("/dang-nhap?from=creator");
      return;
    }
    if (
      !application ||
      profileCode(application.id).slice(1) !== code ||
      application.contact_email.toLowerCase() !== email
    ) {
      notify(
        "Không tìm thấy hồ sơ khớp với mã và email này trong tài khoản.",
        "alert",
      );
      return;
    }
    notify("Đã mở hồ sơ.");
    document.getElementById("creator-profile")?.scrollIntoView();
  }

  const details = application?.registration_details;
  const editable = application?.status === "pending";
  const notice = message && (
    <p
      role={messageType}
      className={messageType === "alert" ? "cr-error" : "cr-notice mt-3"}
    >
      {message}
    </p>
  );

  return (
    <main className="creator-page">
      <div className="cr-wrap">
        <div className="cr-spread">
          <Link className="cr-back" href="/">
            <ArrowLeft size={17} /> Trang chủ Bloomie
          </Link>
        </div>
        {loading ? (
          <div className="cr-card" role="status">
            Đang kiểm tra hồ sơ Creator…
          </div>
        ) : application && user && db ? (
          <>
            {receipt && (
              <div className="cr-notice flex items-start gap-3" role="status">
                <CircleCheck size={22} />
                <div>
                  <strong>Hồ sơ đã được gửi thành công</strong>
                  <p>
                    Bloomie sẽ gửi mã hồ sơ tới email liên hệ của bạn. Đăng nhập
                    bằng tài khoản đã gửi để mở lại hồ sơ bất cứ lúc nào.
                  </p>
                </div>
              </div>
            )}
            <section id="creator-profile" className="cr-card">
              <div className="cr-spread">
                <h1 className="text-3xl">Hồ sơ của bạn</h1>
                <span data-status={application.status} className="cr-status">
                  {statusLabels[application.status] ?? application.status}
                </span>
              </div>
              <p className="mt-2">
                Mã hồ sơ <strong>{profileCode(application.id)}</strong> ·{" "}
                {application.decision_at
                  ? `${application.status === "approved" ? "Duyệt lúc" : "Có kết quả lúc"} ${dateTime.format(new Date(application.decision_at))}`
                  : `Gửi lúc ${dateTime.format(new Date(application.created_at))}`}
              </p>
              <Progress
                status={application.status}
                reviewDays={reviewWindows?.application_days}
              />
              <div className="cr-withdraw-panel">
                {confirmWithdrawal ? (
                  <div id="creator-withdraw-confirm" role="group" aria-label="Xác nhận rút hồ sơ">
                    <strong>Rút hồ sơ Creator?</strong>
                    <p>
                      Hồ sơ sẽ không còn hiển thị trên trang cá nhân và mã, link giới thiệu cũ ngừng hoạt động.
                      Thông tin, minh chứng và lịch sử đơn hàng, hoa hồng cũ được giữ trong quản trị để đối soát.
                      Bạn có thể đăng ký lại bằng tài khoản này.
                    </p>
                    <div className="cr-actions">
                      <button
                        type="button"
                        className="cr-secondary"
                        autoFocus
                        disabled={busy}
                        onClick={() => setConfirmWithdrawal(false)}
                      >
                        Giữ hồ sơ
                      </button>
                      <button
                        type="button"
                        className="cr-danger"
                        disabled={busy || uploading}
                        onClick={() => void withdraw()}
                      >
                        {busy ? "Đang rút hồ sơ…" : "Xác nhận rút hồ sơ"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="cr-secondary cr-withdraw-trigger"
                    aria-expanded={false}
                    aria-controls="creator-withdraw-confirm"
                    disabled={busy || uploading}
                    onClick={() => {
                      setConfirmWithdrawal(true);
                      notify("");
                    }}
                  >
                    Rút hồ sơ
                  </button>
                )}
              </div>
            </section>
            {notice}
            {application.status === "approved" ? (
              <CreatorPartner
                db={db}
                applicationId={application.id}
                draftDays={reviewWindows?.draft_days}
                sampleAddress={details?.sample_address}
              />
            ) : editing && editable ? (
              <div className="mt-4">
                <CreatorForm
                  key={application.id}
                  application={application}
                  email={user.email ?? ""}
                  busy={busy || failed}
                  onSave={save}
                  onCancel={() => {
                    setEditing(false);
                    notify("");
                  }}
                />
              </div>
            ) : (
              <>
                <div className="cr-portal-grid">
                  <section className="cr-card cr-summary">
                    <h2>Thông tin đã cung cấp</h2>
                    <dl>
                      {[
                        ["Họ và tên", application.full_name],
                        [
                          "Email · Số điện thoại",
                          [application.contact_email, application.phone]
                            .filter(Boolean)
                            .join(" · "),
                        ],
                        ["Tỉnh/thành", details?.province],
                        ["Địa chỉ nhận bộ mẫu", details?.sample_address],
                        [
                          "Kênh",
                          [
                            application.channel_name,
                            application.platform,
                            application.followers == null
                              ? ""
                              : `${application.followers.toLocaleString("vi-VN")} người theo dõi`,
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        ],
                        ["Đường dẫn kênh", application.channel_url],
                        [
                          "Lĩnh vực · Khán giả chính",
                          [application.content_field, details?.audience]
                            .filter(Boolean)
                            .join(" · "),
                        ],
                        [
                          "Vai trò · Chuyên ngành",
                          details
                            ? [
                                details.role,
                                details.specialty,
                                details.degree,
                              ].join(" · ")
                            : application.professional_background,
                        ],
                        [
                          "Kinh nghiệm với trẻ",
                          details &&
                            `${details.years} năm · ${details.teaching === "Có" ? "Trực tiếp dạy" : "Không trực tiếp dạy"} tại trường, trung tâm`,
                        ],
                      ]
                        .filter(([, value]) => value)
                        .map(([label, value]) => (
                          <div key={label}>
                            <dt>{label}</dt>
                            <dd>
                              {label === "Đường dẫn kênh" &&
                              typeof value === "string" &&
                              httpsUrl(value) ? (
                                <a
                                  className="underline"
                                  href={value}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {value}
                                </a>
                              ) : (
                                value
                              )}
                            </dd>
                          </div>
                        ))}
                    </dl>
                    {editable && (
                      <>
                        <button
                          className="cr-secondary"
                          onClick={() => {
                            setEditing(true);
                            notify("");
                          }}
                          disabled={busy || uploading}
                        >
                          Sửa thông tin
                        </button>
                        <small>
                          Sửa được đến khi hồ sơ chuyển sang bước Bloomie xem
                          xét.
                        </small>
                      </>
                    )}
                  </section>
                  <CreatorDocuments
                    db={db}
                    userId={user.id}
                    applicationId={application.id}
                    applicationCreatedAt={application.created_at}
                    editable={editable}
                    video={video}
                    setVideo={setVideo}
                    onSaveVideo={() => void saveEvidence(false)}
                    busy={busy}
                    onUploadChange={setUploading}
                  />
                </div>
                {editable && (
                  <div className="cr-card cr-spread cr-review-footer">
                    <p>
                      Bạn có thể gửi khi chưa đủ minh chứng. Sau khi gửi, hồ sơ
                      chuyển sang bước Bloomie xem xét và không sửa được nữa.
                    </p>
                    <button
                      type="button"
                      className="cr-primary"
                      disabled={busy || uploading}
                      onClick={() => void saveEvidence(true)}
                    >
                      Gửi hồ sơ để xét duyệt <ArrowRight size={17} />
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <>
            {!user && (
              <div className="cr-notice cr-spread">
                <p>Đăng nhập để gửi hồ sơ và theo dõi kết quả.</p>
                <Link className="cr-secondary" href="/dang-nhap?from=creator">
                  Đăng nhập / Đăng ký
                </Link>
              </div>
            )}
            <div className="cr-layout">
              <CreatorIntro reviewDays={reviewWindows?.application_days} />
              <div>
                {notice}
                <CreatorForm
                  email={user?.email ?? ""}
                  busy={busy || failed}
                  onSave={save}
                />
                <details className="cr-card mt-4">
                  <summary className="font-bold">
                    Tìm lại hồ sơ bằng mã và email
                  </summary>
                  <form onSubmit={findProfile} className="cr-actions">
                    <label className="cr-field">
                      <span>Mã hồ sơ</span>
                      <input
                        name="code"
                        maxLength={9}
                        placeholder="#0D6B5DB9"
                        required
                      />
                    </label>
                    <label className="cr-field grow">
                      <span>Email liên hệ</span>
                      <input
                        name="email"
                        type="email"
                        maxLength={254}
                        required
                      />
                    </label>
                    <button type="submit" className="cr-secondary self-end">
                      Mở hồ sơ
                    </button>
                  </form>
                </details>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
