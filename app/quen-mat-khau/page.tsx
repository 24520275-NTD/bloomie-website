import type { Metadata } from "next";
import PasswordRecovery from "../components/password-recovery";

export const metadata: Metadata = {
  title: "Quên mật khẩu | Bloomie",
  robots: { index: false },
};

export default function ForgotPasswordPage() {
  return <PasswordRecovery />;
}
