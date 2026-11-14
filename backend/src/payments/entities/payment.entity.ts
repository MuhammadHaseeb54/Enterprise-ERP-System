import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity({ name: "payments" })
export class Payment {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar", nullable: true })
  studentId: string | null;

  @Column({ type: "varchar", nullable: true })
  studentName: string | null;

  @Column({ type: "varchar", nullable: true })
  teacherId: string | null;

  @Column({ type: "varchar", nullable: true })
  teacherName: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  amount: number;

  @Column({ type: "date" })
  paidAt: string;

  @Column({ type: "varchar", nullable: true })
  monthLabel: string | null;

  @Column({ default: "cash" })
  method: string;

  @Column({ type: "enum", enum: ["fee", "salary"], default: "fee" })
  type: "fee" | "salary";

  @CreateDateColumn()
  createdAt: Date;
}
