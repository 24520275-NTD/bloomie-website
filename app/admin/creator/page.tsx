"use client";

import Link from "next/link";
import AdminLayout from "./admin-layout";
import {
  AdminPageHeader,
  AdminSelect,
  DataCard,
  EmptyState,
  FilterBar,
  StatCard,
  StatusBadge,
  type BadgeTone,
} from "./admin-ui";
import { useEffect, useState } from "react";
import { profileCode } from "../../creator/dang-ky/creator-fields";
import { createClient } from "../../lib/supabase-browser";
import CreatorEvaluation from "./creator-evaluation";
import CreatorIntakeForm from "./creator-intake-form";
import CreatorReviewWindows from "./creator-review-windows";
import { creatorRubric } from "./creator-rubric";
import { useCreatorAdminSessionVersion } from "./use-creator-admin-session-version";

const labels = {
  pending: "Chờ xét duyệt",
  reviewing: "Đang xem xét",
  approved: "Đã duyệt",
  rejected: "Chưa được duyệt",
  withdrawn: "Đã rút hồ sơ",
};

type Status = keyof typeof labels;

type Application = {
  id: string;
  user_id: string | null;
  full_name: string;
  channel_name: string;
  platform: string;
  status: Status;
  contact_email: string;
  phone: string;
  channel_url: string;
  content_field: string;
  followers: number;
  introduction: string;
  professional_background: string;
};

export default function CreatorAdminPage() {
  const [supabase] = useState(() => createClient());
  const sessionVersion = useCreatorAdminSessionVersion(supabase);

  return <CreatorAdminContent key={sessionVersion} supabase={supabase} />;
}

function CreatorAdminContent({
  supabase,
}: {
  supabase: ReturnType<typeof createClient>;
}) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [listVersion, setListVersion] = useState(0);
  const [progressById, setProgressById] = useState<Record<
    string,
    number
  > | null>(null);
  const [progressError, setProgressError] = useState(false);
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  const [progressFilter, setProgressFilter] = useState<
    "all" | "ungraded" | "partial" | "complete"
  >("all");

  const progressReady = progressById !== null && !progressError;
  const progressCounts = applications.reduce(
    (counts, item) => {
      const gradedCount = progressById?.[item.id] ?? 0;

      if (gradedCount === 0) {
        counts.ungraded += 1;
      } else if (gradedCount === creatorRubric.length) {
        counts.complete += 1;
      } else {
        counts.partial += 1;
      }

      return counts;
    },
    { ungraded: 0, partial: 0, complete: 0 },
  );
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<
    "newest" | "least-graded" | "most-graded"
  >("newest");
  const [evaluationId, setEvaluationId] = useState<string | null>(null);
  const query = search.trim().toLocaleLowerCase("vi");
  const visibleApplications = applications.filter((item) => {
    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;
    const matchesSearch = [
      profileCode(item.id),
      item.full_name,
      item.channel_name,
      item.platform,
      item.content_field,
    ].some((value) => value?.toLocaleLowerCase("vi").includes(query));
    if (!matchesStatus || !matchesSearch) return false;
    if (progressFilter === "all" || !progressReady) return true;

    const gradedCount = progressById?.[item.id] ?? 0;
    const totalCriteria = creatorRubric.length;

    if (progressFilter === "ungraded") return gradedCount === 0;
    if (progressFilter === "partial") {
      return gradedCount > 0 && gradedCount < totalCriteria;
    }

    return gradedCount === totalCriteria;
  });
  if (progressReady && sortOrder !== "newest") {
    visibleApplications.sort((a, b) => {
      const aCount = progressById?.[a.id] ?? 0;
      const bCount = progressById?.[b.id] ?? 0;

      return sortOrder === "least-graded" ? aCount - bCount : bCount - aCount;
    });
  }
  const [allowed, setAllowed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Đang kiểm tra quyền quản trị…");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) {
          if (active) setMessage("Hãy đăng nhập bằng tài khoản quản trị.");
          return;
        }

        const { data: isAdmin, error } = await supabase.rpc("is_creator_admin");
        if (error) throw error;

        if (isAdmin !== true) {
          if (active) setMessage("Tài khoản này chưa có quyền duyệt hồ sơ.");
          return;
        }

        const { data, error: listError } = await supabase
          .from("creator_applications")
          .select(
            "id,user_id,full_name,channel_name,platform,status,contact_email,phone,channel_url,content_field,followers,introduction,professional_background",
          )
          .order("created_at", { ascending: false });

        if (listError) throw listError;
        if (!active) return;

        setApplications(data ?? []);
        setAllowed(true);
        setMessage("");
        const applicationIds = (data ?? []).map(({ id }) => id);

        if (applicationIds.length > 0) {
          try {
            const { data: evaluations, error: evaluationError } = await supabase
              .from("creator_evaluations")
              .select("application_id,scores")
              .in("application_id", applicationIds);

            if (evaluationError) throw evaluationError;
            if (!active) return;

            const nextProgress: Record<string, number> = {};

            for (const evaluation of evaluations ?? []) {
              nextProgress[evaluation.application_id] = creatorRubric.filter(
                ({ id }) => typeof evaluation.scores?.[id] === "number",
              ).length;
            }

            setProgressById(nextProgress);
            setProgressError(false);
          } catch {
            if (active) setProgressError(true);
          }
        }
      } catch {
        if (active) {
          setMessage(
            "Chưa tải được hồ sơ. Kiểm tra lại bước cấp quyền trong Supabase.",
          );
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [supabase, listVersion]);

  async function saveStatus(id: string, status: Status) {
    setBusy(true);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("creator_applications")
        .update({ status })
        .eq("id", id)
        .select("id,status")
        .single();

      if (error) throw error;

      setApplications((current) =>
        current.map((item) =>
          item.id === data.id ? { ...item, status: data.status } : item,
        ),
      );
      setMessage("Đã lưu trạng thái hồ sơ.");
    } catch {
      setMessage("Chưa lưu được trạng thái. Hãy kiểm tra quyền quản trị.");
    } finally {
      setBusy(false);
    }
  }
  function getProgressLabel(applicationId: string) {
    if (progressError) return "Chưa tải được tiến độ";
    if (progressById === null) return "Đang tải tiến độ…";

    const gradedCount = progressById[applicationId] ?? 0;
    const totalCriteria = creatorRubric.length;

    if (gradedCount === 0) return "Chưa chấm";
    if (gradedCount === totalCriteria) {
      return `Đã chấm đủ ${gradedCount}/${totalCriteria} tiêu chí`;
    }

    return `Đã chấm ${gradedCount}/${totalCriteria} tiêu chí`;
  }
  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setProgressFilter("all");
    setSortOrder("newest");
  }

  const filtersActive =
    search !== "" ||
    statusFilter !== "all" ||
    progressFilter !== "all" ||
    sortOrder !== "newest";

  const statusTones: Record<Status, BadgeTone> = {
    pending: "amber",
    reviewing: "blue",
    approved: "green",
    rejected: "red",
    withdrawn: "gray",
  };

  const header = (
    <AdminPageHeader
      title="Duyệt hồ sơ Creator"
      description={
        <>
          <span className="cl-header-context">Quản trị hệ thống</span> Xem xét,
          chấm điểm và cập nhật trạng thái các hồ sơ đăng ký làm Creator học
          liệu Bloomie.
        </>
      }
      actions={
        allowed && (
          <CreatorIntakeForm
            supabase={supabase}
            onCreated={() => setListVersion((version) => version + 1)}
          />
        )
      }
    />
  );

  if (!allowed)
    return (
      <main className="cl-access">
        {header}
        <p role="status">{message}</p>
      </main>
    );

  return (
    <AdminLayout>
      {header}
      <CreatorReviewWindows db={supabase} />
      <p role="status" className={message ? "mt-4 text-sm" : "sr-only"}>
        {message}
      </p>

      {allowed && (progressReady || applications.length === 0) && (
        <div className="cl-metrics cl-metrics-three">
          {(
            [
              ["ungraded", "Chưa chấm", "Cần xử lý sớm", "gray"],
              ["partial", "Chấm một phần", "Đang hoàn thiện", "amber"],
              ["complete", "Đã chấm đủ", "Đã duyệt xong tiêu chí", "green"],
            ] as const
          ).map(([value, label, description, tone]) => (
            <StatCard
              key={value}
              label={label}
              description={description}
              tone={tone}
              value={progressCounts[value]}
              pressed={progressFilter === value}
              disabled={!progressReady}
              onClick={() =>
                setProgressFilter((current) =>
                  current === value ? "all" : value,
                )
              }
            />
          ))}
        </div>
      )}

      <FilterBar
        label="Bộ lọc hồ sơ Creator"
        actions={
          <>
            <button
              type="button"
              onClick={resetFilters}
              disabled={!filtersActive}
              className="cl-button"
            >
              Đặt lại
            </button>
            <p aria-live="polite">
              Hiển thị{" "}
              <strong>
                {visibleApplications.length}/{applications.length}
              </strong>{" "}
              hồ sơ
            </p>
          </>
        }
      >
        <label className="cl-field">
          Tìm hồ sơ Creator
          <input
            type="search"
            placeholder="Mã hồ sơ, tên, kênh, nền tảng hoặc lĩnh vực"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="cl-field">
          Trạng thái hồ sơ
          <AdminSelect
            value={statusFilter}
            onValueChange={(value) =>
              setStatusFilter(value as typeof statusFilter)
            }
          >
            <option value="all">Tất cả trạng thái</option>
            {Object.entries(labels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </AdminSelect>
        </label>
        <label className="cl-field">
          Tiến độ chấm
          <AdminSelect
            value={progressFilter}
            disabled={!progressReady}
            onValueChange={(value) =>
              setProgressFilter(value as typeof progressFilter)
            }
          >
            <option value="all">Tất cả tiến độ</option>
            <option value="ungraded">Chưa chấm</option>
            <option value="partial">Chấm một phần</option>
            <option value="complete">Đã chấm đủ</option>
          </AdminSelect>
        </label>
        <label className="cl-field">
          Sắp xếp hồ sơ
          <AdminSelect
            value={sortOrder}
            disabled={!progressReady}
            onValueChange={(value) =>
              setSortOrder(value as typeof sortOrder)
            }
          >
            <option value="newest">Mới nhất</option>
            <option value="least-graded">Ít tiêu chí đã chấm trước</option>
            <option value="most-graded">Nhiều tiêu chí đã chấm trước</option>
          </AdminSelect>
        </label>
      </FilterBar>

      {allowed && visibleApplications.length === 0 && (
        <DataCard>
          <EmptyState>
            <p className="font-semibold">
              {applications.length === 0
                ? "Chưa có hồ sơ Creator"
                : "Không có hồ sơ phù hợp với bộ lọc"}
            </p>
            {filtersActive && (
              <button
                type="button"
                onClick={resetFilters}
                className="cl-button"
              >
                Làm mới bộ lọc
              </button>
            )}
          </EmptyState>
        </DataCard>
      )}

      {allowed &&
        visibleApplications.map((item, index) => (
          <DataCard as="article" key={item.id} className="cl-profile">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span aria-hidden="true" className="cl-avatar">
                  {item.full_name.trim().charAt(0).toLocaleUpperCase("vi")}
                </span>
                <div className="min-w-0">
                  <h2 className="wrap-break-word text-lg font-bold">
                    {item.full_name}
                  </h2>
                  <p className="wrap-break-word">
                    {item.channel_name} · {item.platform}
                  </p>
                  <p className="text-sm">Mã hồ sơ {profileCode(item.id)}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <StatusBadge
                  tone={
                    !progressReady || !progressById?.[item.id]
                      ? "gray"
                      : progressById[item.id] === creatorRubric.length
                        ? "green"
                        : "amber"
                  }
                >
                  {getProgressLabel(item.id)}
                </StatusBadge>
                <StatusBadge tone={statusTones[item.status]}>
                  {labels[item.status]}
                </StatusBadge>
              </div>
            </div>

            <details open={index === 0} className="group cl-profile-details">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold text-[var(--green)] [&::-webkit-details-marker]:hidden">
                Chi tiết hồ sơ đăng ký
                <span className="shrink-0 font-medium">
                  <span className="group-open:hidden">Mở rộng ↓</span>
                  <span className="hidden group-open:inline">Thu gọn ↑</span>
                </span>
              </summary>

              <dl className="grid gap-4 px-4 pb-4 sm:grid-cols-2">
                {(
                  [
                    ["Email liên hệ", item.contact_email],
                    ["Số điện thoại", item.phone],
                    ["Đường dẫn kênh", item.channel_url],
                    ["Lượt theo dõi", item.followers?.toLocaleString("vi-VN")],
                    ["Lĩnh vực nội dung", item.content_field],
                    ["Giới thiệu bản thân", item.introduction],
                    [
                      "Học vấn, chuyên môn và kinh nghiệm",
                      item.professional_background,
                    ],
                  ] as const
                ).map(([label, value], fieldIndex) => (
                  <div
                    key={label}
                    className={fieldIndex >= 4 ? "sm:col-span-2" : ""}
                  >
                    <dt className="cl-meta-label">{label}</dt>
                    <dd className="mt-0.5 wrap-break-word whitespace-pre-wrap">
                      {value || "Chưa bổ sung"}
                    </dd>
                  </div>
                ))}
              </dl>
            </details>

            <div className="cl-between cl-edit">
              <form
                key={item.status}
                className="cl-toolbar cl-profile-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const status = new FormData(event.currentTarget).get(
                    "status",
                  );
                  if (
                    typeof status === "string" &&
                    Object.hasOwn(labels, status)
                  ) {
                    void saveStatus(item.id, status as Status);
                  }
                }}
              >
                <label className="cl-field">
                  Trạng thái
                  <AdminSelect
                    name="status"
                    defaultValue={item.status}
                    disabled={busy || item.status === "withdrawn"}
                  >
                    {Object.entries(labels).map(([value, label]) => (
                      <option key={value} value={value} disabled={value === "withdrawn"}>
                        {label}
                      </option>
                    ))}
                  </AdminSelect>
                </label>

                <button
                  type="submit"
                  disabled={busy || item.status === "withdrawn"}
                  className="cl-button"
                  data-primary="true"
                >
                  Lưu trạng thái
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-4 text-sm">
                <Link href={`/admin/creator/${item.id}`} className="cl-link">
                  Xem hồ sơ và minh chứng
                </Link>
                <button
                  type="button"
                  aria-expanded={evaluationId === item.id}
                  onClick={() =>
                    setEvaluationId((current) =>
                      current === item.id ? null : item.id,
                    )
                  }
                  className="cl-link"
                >
                  {evaluationId === item.id
                    ? "Đóng bảng đánh giá"
                    : "Đánh giá Creator →"}
                </button>
              </div>
            </div>

            {evaluationId === item.id && (
              <section
                aria-label="Chấm điểm hồ sơ"
                className="cl-profile-details p-4"
              >
                <CreatorEvaluation
                  applicationId={item.id}
                  onSaved={(gradedCount) => {
                    setProgressById((previous) => ({
                      ...(previous ?? {}),
                      [item.id]: gradedCount,
                    }));
                  }}
                />
              </section>
            )}
          </DataCard>
        ))}
    </AdminLayout>
  );
}
