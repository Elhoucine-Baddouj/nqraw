import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import nodemailer, { type Transporter } from "nodemailer";
import type { AppConfig } from "../../config/configuration";

/**
 * Envoi d'e-mail optionnel (SMTP non configuré par défaut, comme Google OAuth) — en dev, si
 * aucun SMTP n'est configuré, on logge le contenu au lieu d'échouer, pour rester testable sans
 * dépendance externe immédiate. Ne jamais faire ça en production (cf. `assertDeliverable`).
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

  async sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    const smtp = this.config.get("smtp", { infer: true });
    const subject = "Reset your BAC Study Workspace password";
    const text = `Click the link below to choose a new password. This link expires in 30 minutes.\n\n${resetUrl}\n\nIf you didn't request this, you can ignore this email.`;

    if (this.transporter) {
      await this.transporter.sendMail({ from: smtp.from, to, subject, text });
      return;
    }

    this.logger.warn(
      `SMTP not configured — password reset email NOT sent to ${to}. Link (dev only): ${resetUrl}`,
    );
  }

  /** `replyTo` pointe vers l'élève : l'admin peut répondre directement depuis son client mail. */
  async sendContactMessage(
    student: { fullName: string; gmail: string; username: string },
    input: { subject: string; message: string },
  ): Promise<void> {
    const smtp = this.config.get("smtp", { infer: true });
    const contactAdminEmail = this.config.get("contactAdminEmail", { infer: true });
    const subject = `[NQraw contact] ${input.subject}`;
    const text = `From: ${student.fullName} (@${student.username}) <${student.gmail}>\n\n${input.message}`;

    if (this.transporter) {
      await this.transporter.sendMail({ from: smtp.from, to: contactAdminEmail, replyTo: student.gmail, subject, text });
      return;
    }

    this.logger.warn(`SMTP not configured — contact message NOT sent to ${contactAdminEmail}. From ${student.gmail}: ${input.subject}`);
  }

  async sendVerificationCodeEmail(to: string, code: string): Promise<void> {
    const smtp = this.config.get("smtp", { infer: true });
    const subject = "Your BAC Study Workspace verification code";
    const text = `Your verification code is: ${code}\n\nEnter this code in the app to verify your email. This code expires in 10 minutes.\n\nIf you didn't create this account, you can ignore this email.`;

    if (this.transporter) {
      await this.transporter.sendMail({ from: smtp.from, to, subject, text });
      return;
    }

    this.logger.warn(`SMTP not configured — verification code NOT sent to ${to}. Code (dev only): ${code}`);
  }
}
