export const platforms = {
  TikTok: ["tiktok.com"],
  Facebook: ["facebook.com", "fb.com"],
  YouTube: ["youtube.com", "youtu.be"],
  Instagram: ["instagram.com"],
} as const;

export const topics = [
  "Nuôi dạy con",
  "Phát triển ngôn ngữ",
  "Vận động tinh",
  "Giáo dục mầm non – đặc biệt",
  "Đồ chơi – học liệu",
];
export const audiences = [
  "Phụ huynh có con 0–3 tuổi",
  "Phụ huynh có con 3–6 tuổi",
  "Giáo viên",
  "Khác",
];
export const roles = [
  "Phụ huynh",
  "Giáo viên hoặc chuyên viên",
  "Reviewer, người làm nội dung",
];
export const degrees = [
  "Chưa có bằng chuyên môn",
  "Chứng chỉ",
  "Trung cấp",
  "Cao đẳng",
  "Đại học",
  "Sau đại học",
  "Khác",
];
export const stages = [
  "Gửi hồ sơ",
  "Bổ sung minh chứng",
  "Bloomie xem xét",
  "Kết quả",
];
export const statusLabels: Record<string, string> = {
  pending: "Cần bổ sung minh chứng",
  reviewing: "Bloomie đang xem xét",
  approved: "Đã duyệt hợp tác",
  rejected: "Chưa được duyệt",
  withdrawn: "Đã rút hồ sơ",
};

export type Application = {
  id: string;
  created_at: string;
  decision_at?: string | null;
  full_name: string;
  contact_email: string;
  phone: string;
  channel_name: string;
  platform: string;
  channel_url: string;
  followers: number | null;
  content_field: string;
  introduction?: string | null;
  professional_background?: string | null;
  status: string;
  registration_details?: {
    province: string;
    sample_address?: string;
    audience: string;
    role: string;
    degree: string;
    specialty: string;
    years: number;
    workplace: string;
    teaching: string;
    collaborated: string;
    brand: string;
    collaboration_url: string;
    samples: string[];
  } | null;
};

export function httpsUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url
      : null;
  } catch {
    return null;
  }
}

export function profileCode(id: string) {
  return "#" + id.slice(0, 8).toUpperCase();
}

export const dateTime = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});
