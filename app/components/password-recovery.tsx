"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { createClient, hasSupabaseConfig } from "../lib/supabase-browser";
import Storefront from "./storefront";
import "../account.css";

const invalidLink = "Liên kết không hợp lệ hoặc đã hết hạn. Hãy mở email bằng trình duyệt đã gửi yêu cầu hoặc yêu cầu liên kết mới.";
const subscribeToHydration = () => () => {};

export default function PasswordRecovery({ reset = false }: { reset?: boolean }) {
  const recoveryUser = useRef<string | null>(null);
  const inFlight = useRef(false);
  const [checking, setChecking] = useState(reset && hasSupabaseConfig);
  const [canReset, setCanReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);

  useEffect(() => {
    if (!reset || !hasSupabaseConfig) return;

    const { data } = createClient().auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        recoveryUser.current = session.user.id;
        setCanReset(true);
        setChecking(false);
      } else if (!session || session.user.id !== recoveryUser.current) {
        recoveryUser.current = null;
        setCanReset(false);
        setChecking(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [reset]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasSupabaseConfig || inFlight.current) return;
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password") ?? "");
    const confirmation = String(fields.get("confirmPassword") ?? "");
    if (reset && password.length < 8) {
      setErrorMessage("Mật khẩu mới cần ít nhất 8 ký tự.");
      return;
    }
    if (reset && password !== confirmation) {
      setErrorMessage("Hai mật khẩu mới chưa khớp.");
      return;
    }

    const auth = createClient().auth;
    inFlight.current = true;
    setBusy(true);
    setErrorMessage("");
    try {
      if (reset) {
        const userId = recoveryUser.current;
        const { data, error } = await auth.getUser();
        if (!userId || error || data.user?.id !== userId || recoveryUser.current !== userId) {
          setCanReset(false);
          return;
        }
        const { error: updateError } = await auth.updateUser({ password });
        if (updateError) throw updateError;
        recoveryUser.current = null;
        setCanReset(false);
      } else {
        const email = String(fields.get("email") ?? "").trim();
        const { error } = await auth.resetPasswordForEmail(email, {
          redirectTo: new URL("/dat-lai-mat-khau", window.location.origin).href,
        });
        // Give the same acknowledgement whether or not this email is registered.
        if (error && error.code !== "user_not_found" && error.code !== "email_not_confirmed") throw error;
      }
      setFinished(true);
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? error.code : null;
      if (code === "weak_password" || code === "same_password") {
        setErrorMessage(code === "same_password" ? "Hãy chọn mật khẩu khác mật khẩu cũ." : "Mật khẩu mới chưa đủ mạnh. Hãy thử mật khẩu dài và khó đoán hơn.");
      } else if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit") {
        setErrorMessage("Bạn đã thử quá nhiều lần. Hãy đợi một lát rồi thử lại.");
      } else {
        setErrorMessage(reset ? "Chưa đặt lại được mật khẩu. Hãy thử lại hoặc yêu cầu liên kết mới." : "Chưa gửi được yêu cầu. Bạn thử lại nhé.");
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <Storefront>
      <main className="bloomie-auth">
        <section className="auth-form-panel mx-auto max-w-lg rounded-[32px] border border-[#dce5d7] bg-[#fffdf8]">
          <Link href="/dang-nhap" className="auth-back">Quay lại đăng nhập</Link>
          <h1 className="auth-title font-display">{reset ? "Đặt lại mật khẩu" : "Quên mật khẩu?"}</h1>
          {finished ? (
            <>
              <p role="status" className="auth-intro rounded-2xl bg-[#e8f1dd] p-4">
                {reset
                  ? "Mật khẩu mới đã được lưu."
                  : "Nếu email thuộc một tài khoản Bloomie, bạn sẽ nhận được liên kết đặt lại mật khẩu. Hãy kiểm tra cả thư rác và mở liên kết bằng trình duyệt này."}
              </p>
              {reset && <Link href="/tai-khoan" className="bloomie-button mt-4">Về trang cá nhân</Link>}
            </>
          ) : !hasSupabaseConfig ? (
            <p role="alert" className="auth-intro">Kết nối tài khoản đang được thiết lập.</p>
          ) : checking ? (
            <p role="status" className="auth-intro">Đang kiểm tra liên kết…</p>
          ) : reset && !canReset ? (
            <>
              <p role="status" className="auth-intro">{invalidLink}</p>
              <Link href="/quen-mat-khau" className="bloomie-button mt-4">Yêu cầu liên kết mới</Link>
            </>
          ) : (
            <>
              <p className="auth-intro">{reset ? "Chọn mật khẩu mới có ít nhất 8 ký tự." : "Nhập email đã dùng để đăng ký tài khoản Bloomie."}</p>
              <form method="post" onSubmit={submit} className="auth-form">
                <fieldset disabled={busy || !hydrated} className="space-y-4">
                  {reset ? (
                    <>
                      <label className="block text-sm font-semibold">
                        Mật khẩu mới
                        <input name="password" required minLength={8} type="password" autoComplete="new-password" className="bloomie-field mt-2" />
                      </label>
                      <label className="block text-sm font-semibold">
                        Nhập lại mật khẩu mới
                        <input name="confirmPassword" required minLength={8} type="password" autoComplete="new-password" className="bloomie-field mt-2" />
                      </label>
                    </>
                  ) : (
                    <label className="block text-sm font-semibold">
                      Email
                      <input name="email" required maxLength={254} type="email" autoComplete="email" className="bloomie-field mt-2" />
                    </label>
                  )}
                  {errorMessage && <p role="alert" className="text-sm text-[#b42318]">{errorMessage}</p>}
                  <button type="submit" className="bloomie-button w-full">
                    {busy ? "Đang xử lý…" : reset ? "Lưu mật khẩu mới" : "Gửi liên kết đặt lại"}
                  </button>
                </fieldset>
              </form>
            </>
          )}
        </section>
      </main>
    </Storefront>
  );
}
