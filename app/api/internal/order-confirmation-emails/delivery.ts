import nodemailer from "nodemailer";
import type { OrderConfirmation, orderConfirmation } from "./template";

type Email = ReturnType<typeof orderConfirmation>;

export function getOrderEmailSender() {
  const send = getBloomieEmailSender();
  if (!send) return null;
  return (order: OrderConfirmation, email: Email) => send(
    order.email,
    `${order.event === "completed" ? "bloomie-order-completion" : "bloomie-order-confirmation"}/${order.orderId}`,
    `bloomie.order.${order.event === "completed" ? "completed." : ""}${order.orderId}`,
    email,
  );
}

export function getBloomieEmailSender() {
  const provider = process.env.BLOOMIE_ORDER_EMAIL_PROVIDER ?? "resend";

  if (provider === "gmail") {
    const user = process.env.BLOOMIE_GMAIL_USER?.trim();
    const pass = process.env.BLOOMIE_GMAIL_APP_PASSWORD?.replace(/\s/g, "");
    if (!user || !pass) return null;

    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
      connectionTimeout: 4_000,
      greetingTimeout: 3_000,
      socketTimeout: 4_000,
      disableFileAccess: true,
      disableUrlAccess: true,
    });

    return async (recipient: string, _deliveryKey: string, messageKey: string, email: Email) => {
      const result = await transport.sendMail({
        from: { name: "Bloomie", address: user },
        to: { name: "", address: recipient },
        messageId: `<${messageKey}@gmail.com>`,
        ...email,
      });
      if (!result.accepted.length) throw new Error("Recipient not accepted by Gmail");
      return result.messageId;
    };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BLOOMIE_ORDER_EMAIL_FROM;
  if (provider !== "resend" || !apiKey || !from) return null;

  return async (recipient: string, deliveryKey: string, _messageKey: string, email: Email) => {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": deliveryKey,
      },
      body: JSON.stringify({ from, to: [recipient], ...email }),
      signal: AbortSignal.timeout(4_000),
    });
    if (!response.ok) {
      console.error("Resend từ chối yêu cầu gửi email.", response.status);
      throw new Error("Resend rejected the email");
    }

    const result: { id?: string } = await response.json();
    if (!result.id) throw new Error("Missing provider email ID");
    return result.id;
  };
}
