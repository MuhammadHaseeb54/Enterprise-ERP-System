import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { User } from "../users/entities/user.entity";
import { Student } from "../students/entities/student.entity";
import { Teacher } from "../teachers/entities/teacher.entity";
import * as bcrypt from "bcryptjs";
import { EmailService } from "../email/email.service";
import { ConfigService } from "@nestjs/config";
import * as crypto from "crypto";

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Student) private readonly studentRepo: Repository<Student>,
    @InjectRepository(Teacher) private readonly teacherRepo: Repository<Teacher>,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.userRepo.findOne({ where: { email: dto.email } });
    if (existing) {
      throw new BadRequestException("Email already registered");
    }

    const hashed = await this.hashPassword(dto.password);
    const { token, tokenHash, expiresAt } = this.generateToken();

    const user = this.userRepo.create({
      email: dto.email,
      password: hashed,
      name: dto.name,
      role: dto.role,
      isEmailVerified: false,
      emailVerificationToken: tokenHash,
      emailVerificationTokenExpires: expiresAt,
    });

    const saved = await this.userRepo.save(user);

    const frontendUrl = this.config.get<string>("FRONTEND_URL") || "http://localhost:3000";
    const verificationLink = `${frontendUrl}/auth/verify-email?token=${token}`;
    await this.emailService.sendVerificationEmail(saved.email, verificationLink);

    return { id: saved.id, email: saved.email, role: saved.role, name: saved.name };
  }

  async login(dto: LoginDto) {
    const user = await this.validateUser(dto.email, dto.password);

    // Only require email verification for admin registrations; students and teachers
    // are created by admin and marked as verified automatically.
    if (!user.isEmailVerified && user.role === "admin") {
      throw new UnauthorizedException("Email is not verified");
    }

    const token = this.createJwt(user);
    void this.emailService.sendLoginNotification(user.email, user.name).catch(() => {
      // Non-fatal: do not block login if email notification fails
    });

    return {
      accessToken: token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
    };
  }

  async validateUser(email: string, password: string) {
    const user = await this.userRepo.findOne({ where: { email } });
    if (!user) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException("Invalid credentials");
    }

    return user;
  }

  async verifyEmail(token: string) {
    const tokenHash = this.hashToken(token);
    const user = await this.userRepo.findOne({
      where: { emailVerificationToken: tokenHash },
    });

    if (!user || !user.emailVerificationTokenExpires) {
      throw new BadRequestException("Invalid or expired token");
    }

    if (user.emailVerificationTokenExpires < new Date()) {
      throw new BadRequestException("Token expired");
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationTokenExpires = null;
    await this.userRepo.save(user);

    return { message: "Email verified" };
  }

  async forgotPassword(email: string) {
    const user = await this.userRepo.findOne({ where: { email } });
    if (!user) {
      return { message: "If the email exists, a reset link was sent." };
    }

    const { token, tokenHash, expiresAt } = this.generateToken();
    user.passwordResetToken = tokenHash;
    user.passwordResetExpires = expiresAt;
    await this.userRepo.save(user);

    const frontendUrl = this.config.get<string>("FRONTEND_URL") || "http://localhost:3000";
    const resetLink = `${frontendUrl}/auth/reset-password?token=${token}`;
    await this.emailService.sendPasswordResetEmail(user.email, resetLink);

    return { message: "If the email exists, a reset link was sent." };
  }

  /**
   * Allows students/teachers to recover their account via personal email.
   * Looks up the student or teacher by personalEmail, finds their linked User,
   * and sends the password reset link to their personal email.
   */
  async forgotPasswordByPersonalEmail(personalEmail: string) {
    let userId: string | null = null;
    let recoveryEmail = personalEmail;

    const student = await this.studentRepo.findOne({ where: { personalEmail } });
    if (student) {
      userId = student.userId;
    } else {
      const teacher = await this.teacherRepo.findOne({ where: { personalEmail } });
      if (teacher) {
        userId = teacher.userId;
      }
    }

    if (!userId) {
      return { message: "If a matching account exists, a reset link was sent to your personal email." };
    }

    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      return { message: "If a matching account exists, a reset link was sent to your personal email." };
    }

    const { token, tokenHash, expiresAt } = this.generateToken();
    user.passwordResetToken = tokenHash;
    user.passwordResetExpires = expiresAt;
    await this.userRepo.save(user);

    const frontendUrl = this.config.get<string>("FRONTEND_URL") || "http://localhost:3000";
    const resetLink = `${frontendUrl}/auth/reset-password?token=${token}`;
    await this.emailService.sendPasswordResetEmail(recoveryEmail, resetLink);

    return { message: "If a matching account exists, a reset link was sent to your personal email." };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = this.hashToken(token);
    const user = await this.userRepo.findOne({ where: { passwordResetToken: tokenHash } });

    if (!user || !user.passwordResetExpires) {
      throw new BadRequestException("Invalid or expired token");
    }

    if (user.passwordResetExpires < new Date()) {
      throw new BadRequestException("Token expired");
    }

    user.password = await this.hashPassword(newPassword);
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await this.userRepo.save(user);

    return { message: "Password reset successful" };
  }

  private async hashPassword(password: string) {
    return bcrypt.hash(password, 10);
  }

  private createJwt(user: User) {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
  }

  private generateToken() {
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = this.hashToken(token);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    return { token, tokenHash, expiresAt };
  }

  private hashToken(token: string) {
    return crypto.createHash("sha256").update(token).digest("hex");
  }
}
