import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { useRef, useState, type FormEvent } from "react";
import type { createClient } from "../lib/supabase-browser";

const minPasswordLength = 8;
const retryMessage = "Chưa đổi được mật khẩu. Bạn thử lại nhé.";
const sessionMessage = "Phiên đăng nhập đã thay đổi. Bạn mở lại mục Cài đặt & Bảo mật nhé.";
const incorrectPassword = "Mật khẩu hiện tại chưa đúng.";

function passwordError(code?: string) {
  switch (code) {
    case "current_password_mismatch":
    case "current_password_required":
    case "invalid_credentials":
      return incorrectPassword;
    case "same_password":
      return "Mật khẩu mới phải khác mật khẩu hiện tại.";
    case "weak_password":
      return "Mật khẩu mới chưa đủ mạnh. Hãy dùng mật khẩu dài hơn, có chữ hoa, chữ thường, số và ký tự đặc biệt.";
    case "reauthentication_not_valid":
    case "reauth_nonce_missing":
    case "otp_expired":
      return "Mã xác nhận không hợp lệ hoặc đã hết hạn. Bạn có thể gửi lại mã.";
    case "session_expired":
    case "session_not_found":
    case "bad_jwt":
      return sessionMessage;
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Bạn đã thử quá nhiều lần. Vui lòng chờ một lát rồi thử lại.";
    default:
      return retryMessage;
  }
}

export default function ChangePasswordForm({
  supabase,
  email,
  userId,
}: {
  supabase: ReturnType<typeof createClient>;
  email?: string;
  userId: string;
}) {
  const inFlight = useRef(false);
  const [busy, setBusy] = useState<"save" | "send" | null>(null);
  const [error, setError] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [success, setSuccess] = useState(false);

  async function run(action: NonNullable<typeof busy>, task: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(action);
    setError("");
    try {
      await task();
    } catch {
      setError(retryMessage);
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  }

  async function verifyActiveUser() {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data.user?.id === userId) return true;
    setError(sessionMessage);
    return false;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email || inFlight.current) return;
    const fields = new FormData(event.currentTarget);
    const currentPassword = String(fields.get("currentPassword") ?? "");
    const password = String(fields.get("password") ?? "");
    const confirmation = String(fields.get("confirmation") ?? "");
    const nonce = String(fields.get("nonce") ?? "").trim();

    if (!currentPassword || password.length < minPasswordLength) {
      setError("Nhập mật khẩu hiện tại và mật khẩu mới có ít nhất 8 ký tự.");
      return;
    }
    if (password !== confirmation) {
      setError("Hai mật khẩu mới chưa khớp.");
      return;
    }
    if (password === currentPassword) {
      setError(passwordError("same_password"));
      return;
    }

    await run("save", async () => {
      // Verify even when the project has not enforced current_password in Auth
      // settings. Keep this sign-in separate from the browser's active session.
      const verifier = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
          auth: {
            storageKey: `bloomie-password-verification-${crypto.randomUUID()}`,
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        },
      );
      const { data: verified, error: verificationError } = await verifier.auth.signInWithPassword({
        email,
        password: currentPassword,
      });
      if (verificationError) {
        setError(passwordError(verificationError.code));
        return;
      }
      try {
        if (verified.user?.id !== userId || !(await verifyActiveUser())) {
          setError(sessionMessage);
          return;
        }
        const { data, error: updateError } = await supabase.auth.updateUser({
          current_password: currentPassword,
          password,
          nonce: nonce || undefined,
        });
        if (updateError?.code === "reauthentication_needed") {
          setNeedsCode(true);
          setError("Hãy gửi mã xác nhận qua email để tiếp tục.");
        } else if (updateError) {
          setError(passwordError(updateError.code));
        } else if (data.user?.id === userId) {
          setSuccess(true);
        } else {
          setError(sessionMessage);
        }
      } finally {
        if (verified.session) await verifier.auth.signOut({ scope: "local" }).catch(() => undefined);
      }
    });
  }

  async function sendCode() {
    await run("send", async () => {
      if (!(await verifyActiveUser())) return;
      const { error: sendError } = await supabase.auth.reauthenticate();
      if (sendError) setError(passwordError(sendError.code));
      else setCodeSent(true);
    });
  }

  return (
    <section className="mt-4 space-y-3" aria-labelledby="change-password-title">
      <h3 id="change-password-title" className="text-lg font-bold">Đổi mật khẩu</h3>
      {success ? (
        <p role="status" className="rounded-xl bg-[#E8F1DD] p-3 text-sm text-[#245C45]">
          Mật khẩu đã được cập nhật. Hãy dùng mật khẩu mới ở lần đăng nhập tiếp theo.
        </p>
      ) : !email ? (
        <p role="status" className="text-sm text-[#4A5568]">
          Mục này dành cho tài khoản đăng nhập bằng email và mật khẩu.
        </p>
      ) : (
        <form onSubmit={(event) => void submit(event)}>
          <fieldset disabled={busy !== null} className="space-y-3">
            <input type="hidden" name="username" autoComplete="username" value={email} />
            <label className="block text-sm font-semibold">
              Mật khẩu hiện tại
              <input name="currentPassword" type="password" autoComplete="current-password" required className="bloomie-field mt-2 px-3" />
            </label>
            <label className="block text-sm font-semibold">
              Mật khẩu mới
              <input name="password" type="password" autoComplete="new-password" required minLength={minPasswordLength} placeholder="Ít nhất 8 ký tự" className="bloomie-field mt-2 px-3" />
            </label>
            <label className="block text-sm font-semibold">
              Nhập lại mật khẩu mới
              <input name="confirmation" type="password" autoComplete="new-password" required minLength={minPasswordLength} className="bloomie-field mt-2 px-3" />
            </label>
            {needsCode && (
              <div className="space-y-2">
                <button type="button" onClick={() => void sendCode()} className="acct-btn acct-light">
                  {busy === "send" ? "Đang gửi…" : codeSent ? "Gửi lại mã" : "Gửi mã qua email"}
                </button>
                {codeSent && <p role="status" className="text-sm text-[#245C45]">Mã xác nhận đã được gửi tới email của bạn.</p>}
                <label className="block text-sm font-semibold">
                  Mã xác nhận
                  <input name="nonce" autoComplete="one-time-code" inputMode="numeric" required className="bloomie-field mt-2 px-3" />
                </label>
              </div>
            )}
            {error && <p role="alert" className="text-sm text-[#B42318]">{error}</p>}
            <button type="submit" className="acct-btn acct-primary w-full disabled:opacity-60">
              {busy === "save" ? "Đang đổi mật khẩu…" : "Lưu mật khẩu mới"}
            </button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
