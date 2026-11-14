import { Injectable, Logger } from "@nestjs/common";
import { createTransport, Transporter } from "nodemailer";

@Injectable()
export class EmailService {
  private readonly transporter: Transporter;
  private readonly logger = new Logger(EmailService.name);

  constructor() {
    this.transporter = createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASSWORD,
      },
    });
  }

  async sendVerificationEmail(email: string, verificationLink: string) {
    await this.sendEmail(
      email,
      "Verify your email",
      this.buildVerificationTemplate(verificationLink),
    );
  }

  async sendPasswordResetEmail(email: string, resetLink: string) {
    await this.sendEmail(
      email,
      "Reset your password",
      this.buildResetTemplate(resetLink),
    );
  }

  async sendLoginNotification(email: string, userName: string) {
    await this.sendEmail(
      email,
      "New login detected",
      this.buildLoginTemplate(userName),
    );
  }

  private async sendEmail(to: string, subject: string, html: string) {
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_PASSWORD;

    const isPlaceholder = !user || !pass || user.includes("your-email") || pass.includes("your-app-password");
    if (isPlaceholder) {
      this.logger.warn("Email credentials not configured. Skipping email send.");
      return;
    }

    try {
      await this.transporter.sendMail({
        from: `ERP System <${user}>`,
        to,
        subject,
        html,
      });
    } catch (err) {
      // Log but never crash the calling request due to email failure
      this.logger.error(`Failed to send email to ${to}: ${(err as Error).message}`);
    }
  }

  private buildVerificationTemplate(link: string) {
    return `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Verify your email</h2>
        <p>Click the button below to verify your account.</p>
        <p><a href="${link}" style="background:#2563eb;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;">Verify Email</a></p>
        <p>If you did not request this, you can ignore this email.</p>
      </div>
    `;
  }

  private buildResetTemplate(link: string) {
    return `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Reset your password</h2>
        <p>Click the button below to reset your password.</p>
        <p><a href="${link}" style="background:#16a34a;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;">Reset Password</a></p>
        <p>This link expires in 1 hour.</p>
      </div>
    `;
  }

  private buildLoginTemplate(name: string) {
    return `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Login notification</h2>
        <p>Hello ${name},</p>
        <p>We detected a new login to your account.</p>
        <p>If this was not you, please reset your password.</p>
      </div>
    `;
  }
}
