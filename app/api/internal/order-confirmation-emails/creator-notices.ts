import type { SupabaseClient } from "@supabase/supabase-js";

type CreatorJob = {
  application_id: string;
  event: "received" | "approved" | "rejected";
  attempt: number;
  email: string;
};

export async function sendCreatorNotice(
  db: SupabaseClient,
  site: URL,
  send: (
    recipient: string,
    key: string,
    messageId: string,
    email: { subject: string; text: string; html: string },
  ) => Promise<string>,
) {
  const { data, error } = await db.rpc("claim_creator_emails");
  if (error) return Response.json({ claimed: 0, sent: 0 }, { status: 503 });

  const job = (data as CreatorJob[])[0];
  if (!job) return Response.json({ claimed: 0, sent: 0 });

  const code = "#" + job.application_id.slice(0, 8).toUpperCase();
  const profile = new URL("/creator/dang-ky", site);
  const title = {
    received: "Bloomie đã nhận hồ sơ Creator của bạn",
    approved: "Hồ sơ Creator của bạn đã được duyệt",
    rejected: "Đã có kết quả hồ sơ Creator Bloomie",
  }[job.event];
  const help =
    job.event === "received"
      ? "Bạn có thể bổ sung minh chứng trước khi gửi hồ sơ để xét duyệt."
      : "Hãy mở trang Hồ sơ Creator để xem kết quả.";
  const text = `${title}\nMã hồ sơ ${code}\n\n${help}\n\nĐăng nhập bằng tài khoản đã gửi hồ sơ để xem thông tin.\n${profile.href}`;
  const html = `<html lang="vi"><body style="background:#fcfaf4;color:#1d392e;font:16px Arial,sans-serif;padding:24px"><h1>${title}</h1><p>Mã hồ sơ <strong>${code}</strong></p><p>${help}</p><p>Đăng nhập bằng tài khoản đã gửi hồ sơ.</p><a href="${profile.href}">Mở hồ sơ Creator</a></body></html>`;

  try {
    await send(
      job.email,
      `bloomie-creator/${job.application_id}/${job.event}`,
      `bloomie.creator.${job.event}.${job.application_id}`,
      {
        subject: `[Bloomie] ${title} ${code}`,
        text,
        html,
      },
    );
    const { error: markError } = await db.rpc("mark_creator_email_sent", {
      p_application_id: job.application_id,
      p_event: job.event,
      p_attempt: job.attempt,
    });
    if (markError) throw markError;
    return Response.json({ claimed: 1, sent: 1 });
  } catch {
    console.error(
      "Creator notice delivery failed",
      job.application_id,
      job.event,
    );
    return Response.json({ claimed: 1, sent: 0 }, { status: 502 });
  }
}
