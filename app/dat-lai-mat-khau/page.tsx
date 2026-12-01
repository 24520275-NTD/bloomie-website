import type { Metadata } from "next";
import PasswordRecovery from "../components/password-recovery";

export const metadata: Metadata = {
  title: "Đặt lại mật khẩu | Bloomie",
  robots: { index: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return <PasswordRecovery reset />;
}
