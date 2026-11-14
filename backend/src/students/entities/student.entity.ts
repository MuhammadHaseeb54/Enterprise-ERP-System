import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";

@Entity({ name: "students" })
export class Student {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @OneToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user: User;

  @Column({ type: "varchar" })
  userId: string;

  @Column({ type: "varchar", nullable: true })
  fullName: string | null;

  @Column({ type: "date", nullable: true })
  dateOfBirth: string | null;

  @Column({ type: "varchar", nullable: true })
  gender: string | null;

  @Column({ type: "varchar", nullable: true })
  nationalId: string | null;

  @Column({ type: "varchar", nullable: true })
  personalEmail: string | null;

  @Column({ type: "varchar", nullable: true })
  phone: string | null;

  @Column({ type: "varchar", nullable: true })
  guardianName: string | null;

  @Column({ type: "varchar", nullable: true })
  guardianPhone: string | null;

  @Column({ type: "varchar", nullable: true })
  address: string | null;

  @Column({ type: "varchar", nullable: true })
  classroom: string | null;

  @Column({ type: "varchar" })
  rollNumber: string;

  @Column({ type: "varchar" })
  batch: string;

  @Column({ type: "date", nullable: true })
  enrollmentDate: string | null;

  @Column({ type: "date", nullable: true })
  admissionDate: string | null;

  @Column({ type: "enum", enum: ["Active", "Dropped", "Graduated"], default: "Active" })
  enrollmentStatus: "Active" | "Dropped" | "Graduated";

  @Column({ type: "varchar", nullable: true })
  scholarship: string | null;

  @Column({ type: "simple-array", nullable: true })
  siblings: string[] | null;

  @Column({ type: "text", nullable: true })
  image: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  monthlyFee: number;

  @Column({ type: "date", nullable: true })
  graduationDate: string | null;

  @Column({ type: "date", nullable: true })
  droppedDate: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
