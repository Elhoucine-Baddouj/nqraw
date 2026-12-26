import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import nodemailer, { type Transporter } from "nodemailer";
import type { AppConfig } from "../../config/configuration";

/**
 * Envoi d'e-mail optionnel (ni Resend ni SMTP configurés par défaut, comme Google OAuth) — en dev,
 * si aucun des deux n'est configuré, on logge le contenu au lieu d'échouer, pour rester testable
 * sans dépendance externe immédiate. Ne jamais faire ça en production.
 *
 * Resend (API HTTP, port 443) est tenté en premier : certains hébergeurs cloud (constaté sur
 * Render) bloquent les connexions SMTP sortantes vers Gmail quel que soit le port, ce qui faisait
 * échouer silencieusement (puis bruyamment, via une exception non gérée) sign up/reset password.
 * Le SMTP reste en repli pour les environnements où il fonctionne.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: ConfigService<AppConfig, true>) {
    const smtp = this.config.get("smtp", { infer: true });
    if (smtp.configured) {
      this.transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.port === 465,
        auth: { user: smtp.user, pass: smtp.pass },
      });
    }
  }

  private async sendViaResend(to: string, subject: string, text: string, replyTo?: string): Promise<void> {
    const resend = this.config.get("resend", { infer: true });
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resend.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: resend.from,
        to,
        subject,
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Resend API error (${response.status}): ${body}`);
    }
  }

  private async send(to: string, subject: string, text: string, replyTo?: string): Promise<void> {
    const resend = this.config.get("resend", { infer: true });
    if (resend.configured) {
      await this.sendViaResend(to, subject, text, replyTo);
      return;
    }

    if (this.transporter) {
      const smtp = this.config.get("smtp", { infer: true });
      await this.transporter.sendMail({ from: smtp.from, to, subject, text, ...(replyTo ? { replyTo } : {}) });
      return;
    }

    this.logger.warn(`No email provider configured — email NOT sent to ${to}. Subject: ${subject}`);
  }

  async sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    const subject = "Reset your BAC Study Workspace password";
    const text = `Click the link below to choose a new password. This link expires in 30 minutes.\n\n${resetUrl}\n\nIf you didn't request this, you can ignore this email.`;
    await this.send(to, subject, text);
  }

  /** `replyTo` pointe vers l'élève : l'admin peut répondre directement depuis son client mail. */
  async sendContactMessage(
    student: { fullName: string; gmail: string; username: string },
    input: { subject: string; message: string },
  ): Promise<void> {
    const contactAdminEmail = this.config.get("contactAdminEmail", { infer: true });
    const subject = `[NQraw contact] ${input.subject}`;
    const text = `From: ${student.fullName} (@${student.username}) <${student.gmail}>\n\n${input.message}`;
    await this.send(contactAdminEmail, subject, text, student.gmail);
  }

  async sendVerificationCodeEmail(to: string, code: string): Promise<void> {
    const subject = "Your BAC Study Workspace verification code";
    const text = `Your verification code is: ${code}\n\nEnter this code in the app to verify your email. This code expires in 10 minutes.\n\nIf you didn't create this account, you can ignore this email.`;
    await this.send(to, subject, text);
  }
}
