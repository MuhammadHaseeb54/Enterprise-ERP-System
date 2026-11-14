import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from "typeorm";
import type { UserRole } from "../../common/types/user.types";

@Entity({ name: "users" })
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column({ type: "enum", enum: ["admin", "teacher", "student"] })
  role: UserRole;

  @Column()
  name: string;

  @Column({ default: false })
  isEmailVerified: boolean;

  @Column({ type: "varchar", nullable: true })
  emailVerificationToken: string | null;

  @Column({ type: "timestamp", nullable: true })
  emailVerificationTokenExpires: Date | null;

  @Column({ type: "varchar", nullable: true })
  passwordResetToken: string | null;

  @Column({ type: "timestamp", nullable: true })
  passwordResetExpires: Date | null;

  @Column({ type: "varchar", nullable: true })
  refreshTokenHash: string | null;

  @Column({ type: "timestamp", nullable: true })
  refreshTokenExpires: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
