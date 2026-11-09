import nodemailer, { type Transporter } from "nodemailer";
import { getEnvironment } from "@/lib/env";

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
};

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  transporter ??= nodemailer.createTransport(getEnvironment().SMTP_URL);
  return transporter;
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  await getTransporter().sendMail({ from: getEnvironment().EMAIL_FROM, ...message });
}
