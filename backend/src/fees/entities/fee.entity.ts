import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Student } from "../../students/entities/student.entity";

@Entity({ name: "fees" })
export class Fee {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Student, { onDelete: "CASCADE" })
  student: Student;

  @Column()
  studentId: string;

  /** e.g. "2025-02" — month key (YYYY-MM) */
  @Column({ type: "varchar", nullable: true })
  monthYear: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  amount: number;

  /** Legacy: due date (kept for backward compat) */
  @Column({ type: "date", nullable: true })
  dueDate: string | null;

  /** Voucher issue date */
  @Column({ type: "date", nullable: true })
  voucherIssueDate: string | null;

  /** Simple paid flag */
  @Column({ type: "boolean", default: false })
  paid: boolean;

  @Column({ type: "date", nullable: true })
  paidDate: string | null;

  /** "pending" | "paid" | "overdue" — kept for backward compat */
  @Column({ type: "varchar", default: "pending" })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
