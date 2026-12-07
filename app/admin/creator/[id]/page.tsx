"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Fragment, useEffect, useState } from "react";
import CreatorProfileReview from "../creator-profile-review";
import CreatorEvidenceLinks from "../creator-evidence-links";
import CreatorCollaborations from "../creator-collaborations";
import CreatorQualifications from "../creator-qualifications";
import { createClient } from "../../../lib/supabase-browser";
import CreatorAvatar from "../creator-avatar";
import CreatorPartnership from "../creator-partnership";
import type { Application } from "../../../creator/dang-ky/creator-fields";
import { useCreatorAdminSessionVersion } from "../use-creator-admin-session-version";
import AdminLayout from "../admin-layout";
import { AdminPageHeader, DataCard } from "../admin-ui";

type CreatorProfile = {
  id: string;
  user_id: string | null;
  created_at: string;
  withdrawn_at?: string | null;
  status: string;
  full_name: string;
  channel_name: string;
  platform: string;
  contact_email: string;
  phone: string;
  channel_url: string;
  content_field: string;
  followers: number;
  introduction: string | null;
  professional_background: string | null;
  registration_details?: Application["registration_details"];
  evidence_video_url?: string | null;
  partnership_group?: string | null;
  affiliate_rate_bps?: number | null;
  partnership_fee_vnd?: number | null;
  referral_code?: string | null;
};

export default function CreatorProfilePage() {
  const [supabase] = useState(() => createClient());
  const sessionVersion = useCreatorAdminSessionVersion(supabase);

  return <CreatorProfileContent key={sessionVersion} supabase={supabase} />;
}

function CreatorProfileContent({
  supabase,
}: {
  supabase: ReturnType<typeof createClient>;
}) {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [message, setMessage] = useState("Đang tải hồ sơ…");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const { data: auth } = await supabase.auth.getUser();
        if (!active) return;

        if (!auth.user) {
          setMessage("Hãy đăng nhập bằng tài khoản quản trị.");
          return;
        }

        const { data: isAdmin, error: permissionError } =
          await supabase.rpc("is_creator_admin");

        if (permissionError) throw permissionError;
        if (!active) return;

        if (isAdmin !== true) {
          setMessage("Tài khoản này chưa có quyền xem hồ sơ Creator.");
          return;
        }

        const { data, error } = await supabase
          .from("creator_applications")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (error) throw error;
        if (!active) return;

        setProfile(data);
        setMessage(data ? "" : "Không tìm thấy hồ sơ Creator.");
      } catch {
        if (active) setMessage("Chưa tải được hồ sơ. Hãy thử tải lại trang.");
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [id, supabase]);

  const currentProfile = profile?.id === id ? profile : null;

  const backLink = (
    <Link href="/admin/creator" className="cl-button">
      ← Về danh sách Creator
    </Link>
  );

  if (!currentProfile) {
    return (
      <main className="cl-access">
        <DataCard className="mx-auto max-w-2xl space-y-4">
          {backLink}
          {message && <p role="status">{message}</p>}
        </DataCard>
      </main>
    );
  }

  return (
    <AdminLayout>
      <AdminPageHeader
        title={currentProfile.full_name}
        description={`${currentProfile.channel_name} · ${currentProfile.platform}`}
        actions={backLink}
      />
      {currentProfile.status === "withdrawn" && (
        <p role="status" className="text-sm text-slate-600">
          Creator đã rút hồ sơ này. Mã giới thiệu cũ không còn hoạt động; lịch sử đơn và hoa hồng vẫn được giữ để đối soát.
        </p>
      )}

      <div className="grid w-full min-w-0 max-w-5xl gap-4">
        <Fragment key={currentProfile.id}>
          <CreatorAvatar
            applicationId={currentProfile.id}
            fullName={currentProfile.full_name}
            supabase={supabase}
          />

          <DataCard className="cl-profile">
            <h2 className="font-semibold">Thông tin liên hệ và kênh</h2>
            <dl className="mt-3 grid gap-3 wrap-anywhere sm:grid-cols-2">
              <div>
                <dt className="font-medium">Email</dt>
                <dd>{currentProfile.contact_email}</dd>
              </div>
              <div>
                <dt className="font-medium">Điện thoại</dt>
                <dd>{currentProfile.phone}</dd>
              </div>
              <div>
                <dt className="font-medium">Đường dẫn kênh</dt>
                <dd>{currentProfile.channel_url}</dd>
              </div>
              <div>
                <dt className="font-medium">Lĩnh vực nội dung</dt>
                <dd>{currentProfile.content_field}</dd>
              </div>
              <div>
                <dt className="font-medium">Người theo dõi</dt>
                <dd>
                  {currentProfile.followers?.toLocaleString("vi-VN") ??
                    "Chưa cung cấp"}
                </dd>
              </div>
            </dl>
          </DataCard>

          <DataCard className="cl-profile space-y-3">
            <h2 className="font-semibold">Giới thiệu và chuyên môn</h2>
            <p className="whitespace-pre-wrap">
              {currentProfile.introduction || "Chưa có giới thiệu."}
            </p>
            <p className="whitespace-pre-wrap">
              {currentProfile.professional_background ||
                "Chưa bổ sung chuyên môn và kinh nghiệm."}
            </p>
          </DataCard>

          {currentProfile.registration_details && (
            <DataCard className="cl-profile">
              <h2 className="font-semibold">Thông tin đăng ký bổ sung</h2>
              <dl className="mt-3 grid gap-3 wrap-anywhere sm:grid-cols-2">
                {[
                  ["Tỉnh/thành", currentProfile.registration_details.province],
                  [
                    "Địa chỉ nhận bộ mẫu",
                    currentProfile.registration_details.sample_address,
                  ],
                  [
                    "Khán giả chính",
                    currentProfile.registration_details.audience,
                  ],
                  [
                    "Đang trực tiếp dạy trẻ",
                    currentProfile.registration_details.teaching,
                  ],
                  [
                    "Từng hợp tác",
                    currentProfile.registration_details.collaborated,
                  ],
                  ["Thương hiệu", currentProfile.registration_details.brand],
                  [
                    "Link bài hợp tác",
                    currentProfile.registration_details.collaboration_url,
                  ],
                  [
                    "Nội dung tiêu biểu",
                    currentProfile.registration_details.samples?.join("\n"),
                  ],
                  ["Link video minh chứng", currentProfile.evidence_video_url],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <div key={label}>
                      <dt className="font-medium">{label}</dt>
                      <dd className="whitespace-pre-wrap">{value}</dd>
                    </div>
                  ))}
              </dl>
            </DataCard>
          )}

          <CreatorQualifications
            applicationId={currentProfile.id}
            supabase={supabase}
          />

          <CreatorProfileReview
            applicationId={currentProfile.id}
            userId={currentProfile.user_id}
            applicationCreatedAt={currentProfile.created_at}
            applicationWithdrawnAt={currentProfile.withdrawn_at}
            supabase={supabase}
          />
          <CreatorEvidenceLinks
            applicationId={currentProfile.id}
            supabase={supabase}
          />
          <CreatorCollaborations
            applicationId={currentProfile.id}
            supabase={supabase}
          />
          <CreatorPartnership
            db={supabase}
            applicationId={currentProfile.id}
            group={currentProfile.partnership_group}
            rate={currentProfile.affiliate_rate_bps}
            fee={currentProfile.partnership_fee_vnd}
            code={currentProfile.referral_code}
          />
        </Fragment>
      </div>
    </AdminLayout>
  );
}
