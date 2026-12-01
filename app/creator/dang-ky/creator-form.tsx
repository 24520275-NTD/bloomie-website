"use client";

import { ArrowRight, CircleCheck } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  audiences,
  degrees,
  httpsUrl,
  platforms,
  roles,
  stages,
  topics,
  type Application,
} from "./creator-fields";

export function CreatorIntro({ reviewDays }: { reviewDays?: number | null }) {
  return (
    <aside className="cr-intro">
      <p className="cr-eyebrow">Cộng đồng Creator Bloomie</p>
      <h1>
        Đăng ký trở
        <br className="hidden sm:block" /> thành Creator
      </h1>
      <p>
        Bloomie tìm những người đồng hành hiểu trẻ nhỏ và nói đúng về học liệu.
        Hãy cho chúng mình biết về kênh, chuyên môn và kinh nghiệm của bạn.
      </p>
      <section className="cr-aside cr-benefits">
        <h2>Quyền lợi khi hợp tác</h2>
        <ul>
          {[
            "Nhận bộ học liệu mẫu để trải nghiệm trước khi giới thiệu",
            "Sáng tạo theo phong cách riêng, có Content Brief định hướng từ Bloomie",
            "Hoa hồng trên mỗi đơn hợp lệ, xem được trong trang hồ sơ",
          ].map((text) => (
            <li key={text}>
              <CircleCheck size={15} />
              {text}
            </li>
          ))}
        </ul>
      </section>
      <section className="cr-aside">
        <h2>Hồ sơ được xét thế nào</h2>
        <ol>
          {stages.map((stage, index) => (
            <li key={stage}>
              <span>{index + 1}.</span>
              {
                [
                  "Gửi hồ sơ",
                  "Bổ sung minh chứng (không bắt buộc)",
                  reviewDays == null
                    ? "Bloomie xem xét hồ sơ"
                    : `Bloomie xem xét trong khoảng ${reviewDays} ngày làm việc`,
                  "Nhận kết quả qua email và trang hồ sơ",
                ][index]
              }
            </li>
          ))}
        </ol>
        <h2 className="cr-aside-subhead">Bloomie quan tâm</h2>
        <ul className="cr-criteria">
          {[
            "Người xem có phải phụ huynh có con nhỏ",
            "Nội dung có hướng dẫn rõ và nói đúng",
            "Chuyên môn, kinh nghiệm làm việc với trẻ",
            "Mức tương tác thật của kênh",
          ].map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </section>
    </aside>
  );
}

function Field({
  label,
  required,
  help,
  children,
}: {
  label: string;
  required?: boolean;
  help?: string;
  children: ReactNode;
}) {
  return (
    <label className="cr-field">
      <span>
        {label} {required && <b>*</b>}
      </span>
      {children}
      {help && <small>{help}</small>}
    </label>
  );
}

function FormSection({
  step,
  title,
  caption,
  children,
}: {
  step: number;
  title: string;
  caption: string;
  children: ReactNode;
}) {
  return (
    <fieldset
      className="cr-section"
      aria-labelledby={`creator-section-${step}`}
    >
      <div className="cr-section-heading">
        <span>{step}</span>
        <div>
          <h3 id={`creator-section-${step}`}>{title}</h3>
          <p>{caption}</p>
        </div>
      </div>
      {children}
    </fieldset>
  );
}

function Choices({
  name,
  options,
  initial,
}: {
  name: string;
  options: string[];
  initial?: string;
}) {
  return (
    <div className="cr-choices">
      {options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            value={option}
            defaultChecked={initial === option}
            required
          />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );
}

export default function CreatorForm({
  application,
  email,
  busy,
  onSave,
  onCancel,
}: {
  application?: Application;
  email: string;
  busy: boolean;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
  onCancel?: () => void;
}) {
  const details = application?.registration_details;
  const [selected, setSelected] = useState(() =>
    topics.filter((topic) =>
      application?.content_field.split(", ").includes(topic),
    ),
  );
  const [collaborated, setCollaborated] = useState(details?.collaborated ?? "");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const fields = new FormData(event.currentTarget);
    const value = (name: string) => String(fields.get(name) ?? "").trim();
    const platform = value("platform") as keyof typeof platforms;
    const channel = httpsUrl(value("channel_url"));
    if (
      !channel ||
      !platforms[platform]?.some(
        (host) =>
          channel.hostname === host || channel.hostname.endsWith("." + host),
      )
    ) {
      setError("Đường dẫn HTTPS của kênh phải khớp với nền tảng đã chọn.");
      return;
    }
    if (!selected.length) {
      setError("Hãy chọn từ 1 đến 3 lĩnh vực nội dung.");
      return;
    }
    const samples = fields
      .getAll("samples")
      .map((value) => String(value).trim())
      .filter(Boolean);
    const collaborationUrl =
      collaborated === "Đã từng" ? value("collaboration_url") : "";
    if (
      samples.some((link) => !httpsUrl(link)) ||
      (collaborationUrl && !httpsUrl(collaborationUrl))
    ) {
      setError(
        "Các đường dẫn nội dung và bài hợp tác phải bắt đầu bằng https://.",
      );
      return;
    }
    const registration = {
      province: value("province"),
      sample_address: value("sample_address"),
      audience: value("audience"),
      role: value("role"),
      degree: value("degree"),
      specialty: value("specialty"),
      years: Number(value("years")),
      workplace: value("workplace"),
      teaching: value("teaching"),
      collaborated,
      brand: collaborated === "Đã từng" ? value("brand") : "",
      collaboration_url: collaborationUrl,
      samples,
    };
    await onSave({
      full_name: value("full_name"),
      channel_name: value("channel_name"),
      contact_email: value("contact_email"),
      phone: value("phone"),
      platform,
      followers: Number(value("followers")),
      channel_url: channel.href,
      content_field: selected.join(", "),
      introduction: value("introduction"),
      professional_background: [
        registration.role,
        registration.degree,
        registration.specialty,
        `${registration.years} năm làm việc với trẻ`,
        registration.workplace,
      ]
        .filter(Boolean)
        .join(" · "),
      registration_details: registration,
      consent: fields.get("consent") === "on",
    });
  }

  return (
    <form className="cr-card cr-form" onSubmit={submit}>
      <header>
        <h2>
          {application ? "Sửa thông tin hồ sơ" : "Thông tin đăng ký hợp tác"}
        </h2>
        <p>Mục có dấu * là bắt buộc. Mất khoảng 5 phút.</p>
      </header>
      <fieldset disabled={busy} className="cr-form-body">
        <FormSection
          step={1}
          title="Liên hệ"
          caption="Để Bloomie gửi kết quả và sản phẩm mẫu cho bạn."
        >
          <div className="cr-grid cr-three">
            <Field label="Họ và tên" required>
              <input
                name="full_name"
                autoComplete="name"
                placeholder="Nguyễn Thị Lan"
                minLength={2}
                maxLength={100}
                defaultValue={application?.full_name}
                required
              />
            </Field>
            <Field label="Tên kênh" required>
              <input
                name="channel_name"
                placeholder="Cô Lan dạy bé"
                maxLength={150}
                defaultValue={application?.channel_name}
                required
              />
            </Field>
            <Field label="Email liên hệ" required>
              <input
                name="contact_email"
                type="email"
                autoComplete="email"
                maxLength={254}
                defaultValue={application?.contact_email ?? email}
                required
              />
            </Field>
            <Field label="Số điện thoại" required help="10 số, bắt đầu bằng 0.">
              <input
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                pattern="0[0-9]{9}"
                maxLength={10}
                placeholder="0912345678"
                defaultValue={application?.phone?.replace(/\s/g, "")}
                required
              />
            </Field>
            <Field label="Tỉnh/thành" help="Để gửi sản phẩm mẫu.">
              <input
                name="province"
                list="creator-province"
                autoComplete="address-level1"
                placeholder="Chọn hoặc nhập tỉnh/thành"
                maxLength={100}
                defaultValue={details?.province}
              />
            </Field>
            <datalist id="creator-province">
              {[
                "Hà Nội",
                "Hải Phòng",
                "Huế",
                "Đà Nẵng",
                "Cần Thơ",
                "TP. Hồ Chí Minh",
                "Đồng Nai",
              ].map((place) => (
                <option key={place} value={place} />
              ))}
            </datalist>
            <div className="sm:col-span-2">
              <Field
                label="Địa chỉ nhận bộ học liệu mẫu"
                help="Không bắt buộc. Bloomie dùng địa chỉ này để gửi bộ mẫu nếu hồ sơ được duyệt."
              >
                <input
                  name="sample_address"
                  autoComplete="street-address"
                  maxLength={500}
                  defaultValue={details?.sample_address}
                />
              </Field>
            </div>
          </div>
        </FormSection>
        <FormSection
          step={2}
          title="Kênh của bạn"
          caption="Bloomie xem các video công khai trên kênh để đánh giá, không cần mật khẩu hay quyền truy cập."
        >
          <div className="cr-grid cr-two">
            <Field label="Nền tảng chính" required>
              <select
                name="platform"
                defaultValue={application?.platform ?? ""}
                required
              >
                <option value="">Chọn nền tảng</option>
                {Object.keys(platforms).map((platform) => (
                  <option key={platform}>{platform}</option>
                ))}
              </select>
            </Field>
            <Field
              label="Số người theo dõi"
              required
              help="Ghi đúng số đang hiện trên trang kênh."
            >
              <input
                name="followers"
                type="number"
                min={0}
                max={2147483647}
                placeholder="12.500"
                defaultValue={application?.followers ?? undefined}
                required
              />
            </Field>
          </div>
          <Field
            label="Đường dẫn kênh"
            required
            help="Phải là link của nền tảng bạn chọn ở trên."
          >
            <input
              name="channel_url"
              type="url"
              placeholder="https://www.tiktok.com/@tenkenh"
              maxLength={1000}
              defaultValue={application?.channel_url}
              required
            />
          </Field>
          <fieldset className="cr-field">
            <legend>
              Lĩnh vực nội dung <b>*</b>
            </legend>
            <span className="cr-count" aria-live="polite">
              Đã chọn {selected.length}/3
            </span>
            <div className="cr-choices">
              {topics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={selected.includes(topic)}
                  disabled={!selected.includes(topic) && selected.length === 3}
                  onClick={() =>
                    setSelected((current) =>
                      current.includes(topic)
                        ? current.filter((value) => value !== topic)
                        : [...current, topic],
                    )
                  }
                >
                  {topic}
                </button>
              ))}
            </div>
            <small>Chọn 1 đến 3 lĩnh vực gần nhất với nội dung bạn làm.</small>
          </fieldset>
          <fieldset className="cr-field">
            <legend>
              Khán giả chính của kênh <b>*</b>
            </legend>
            <Choices
              name="audience"
              options={audiences}
              initial={details?.audience}
            />
          </fieldset>
          <Field label="Giới thiệu kênh">
            <textarea
              name="introduction"
              rows={3}
              maxLength={3000}
              defaultValue={application?.introduction ?? ""}
              placeholder="Chia sẻ ngắn về nội dung và khán giả của kênh"
            />
          </Field>
        </FormSection>
        <FormSection
          step={3}
          title="Chuyên môn và kinh nghiệm"
          caption="Sản phẩm dành cho trẻ nhỏ, nên Bloomie ưu tiên người hiểu cách trẻ học."
        >
          <fieldset className="cr-field">
            <legend>
              Bạn là <b>*</b>
            </legend>
            <Choices name="role" options={roles} initial={details?.role} />
          </fieldset>
          <div className="cr-grid cr-three">
            <Field label="Trình độ" required>
              <select
                name="degree"
                defaultValue={details?.degree ?? ""}
                required
              >
                <option value="">Chọn trình độ</option>
                {degrees.map((degree) => (
                  <option key={degree}>{degree}</option>
                ))}
              </select>
            </Field>
            <Field
              label="Chuyên ngành"
              required
              help="Đúng ngành: giáo dục mầm non, giáo dục đặc biệt, ngôn ngữ trị liệu. Ngành gần: tâm lý, y – điều dưỡng."
            >
              <input
                name="specialty"
                list="creator-specialties"
                required
                maxLength={200}
                defaultValue={details?.specialty}
                placeholder="Chọn hoặc nhập chuyên ngành"
              />
            </Field>
            <datalist id="creator-specialties">
              {[
                "Giáo dục mầm non",
                "Giáo dục đặc biệt",
                "Ngôn ngữ trị liệu",
                "Tâm lý",
                "Y – Điều dưỡng",
                "Chưa có",
              ].map((specialty) => (
                <option key={specialty} value={specialty} />
              ))}
            </datalist>
            <Field label="Số năm làm việc với trẻ" required>
              <input
                name="years"
                type="number"
                min={0}
                max={80}
                defaultValue={details?.years}
                placeholder="0"
                required
              />
            </Field>
          </div>
          <Field label="Nơi công tác">
            <input
              name="workplace"
              maxLength={200}
              defaultValue={details?.workplace}
            />
          </Field>
          <fieldset className="cr-field">
            <legend>
              Bạn có đang trực tiếp dạy trẻ tại trường hoặc trung tâm không?{" "}
              <b>*</b>
            </legend>
            <Choices
              name="teaching"
              options={["Có", "Không"]}
              initial={details?.teaching}
            />
          </fieldset>
          <fieldset className="cr-field">
            <legend>
              Bạn đã từng hợp tác với thương hiệu nào chưa? <b>*</b>
            </legend>
            <div className="cr-choices">
              {["Đã từng", "Chưa"].map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name="collaborated"
                    value={option}
                    checked={collaborated === option}
                    onChange={() => setCollaborated(option)}
                    required
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {collaborated === "Đã từng" && (
            <div className="cr-grid cr-two">
              <Field label="Tên thương hiệu">
                <input
                  name="brand"
                  maxLength={200}
                  defaultValue={details?.brand}
                />
              </Field>
              <Field label="Link một bài hợp tác">
                <input
                  name="collaboration_url"
                  type="url"
                  maxLength={1000}
                  defaultValue={details?.collaboration_url}
                />
              </Field>
            </div>
          )}
          <fieldset className="cr-field">
            <legend>Link nội dung tiêu biểu</legend>
            {[0, 1, 2].map((index) => (
              <input
                key={index}
                aria-label={`Link nội dung tiêu biểu ${index + 1}`}
                name="samples"
                type="url"
                maxLength={1000}
                placeholder="https://"
                defaultValue={details?.samples?.[index]}
              />
            ))}
            <small>Tối đa 3 link. Giúp Bloomie hiểu cách bạn truyền tải.</small>
          </fieldset>
        </FormSection>
        <FormSection
          step={4}
          title="Cam kết"
          caption="Vì nội dung có liên quan đến trẻ em."
        >
          <div className="cr-consent">
            <label>
              <input
                type="checkbox"
                name="consent"
                required
                defaultChecked={Boolean(details)}
              />{" "}
              <span>
                Tôi đồng ý và cam kết thông tin khai là trung thực, gắn nhãn nội
                dung hợp tác, có sự đồng ý của cha mẹ khi quay trẻ, bảo vệ thông
                tin cá nhân của trẻ và cho phép Bloomie xử lý dữ liệu để xét hồ
                sơ.
              </span>
            </label>
            <details>
              <summary>Xem chi tiết</summary>
              <p>
                Bloomie dùng thông tin liên hệ, thông tin kênh và minh chứng để
                xét hồ sơ, thông báo kết quả và trao đổi về việc hợp tác. Hãy
                che ngày sinh, số hiệu văn bằng và dữ liệu cá nhân của trẻ trước
                khi tải minh chứng.
              </p>
            </details>
          </div>
        </FormSection>
        {error && (
          <p className="cr-error" role="alert">
            {error}
          </p>
        )}
        <footer className="cr-actions">
          <button className="cr-primary" type="submit">
            {busy ? "Đang lưu…" : application ? "Lưu thông tin" : "Gửi hồ sơ"}{" "}
            <ArrowRight size={17} />
          </button>
          {onCancel ? (
            <button className="cr-secondary" type="button" onClick={onCancel}>
              Hủy
            </button>
          ) : (
            <small>Sau khi gửi, bạn tải minh chứng ở trang hồ sơ.</small>
          )}
        </footer>
      </fieldset>
    </form>
  );
}
