import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Teacher } from "../../teachers/entities/teacher.entity";

@Entity({ name: "salaries" })
export class Salary {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Teacher, { onDelete: "CASCADE" })
  teacher: Teacher;

  @Column()
  teacherId: string;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  amount: number;

  @Column({ type: "date" })
  dueDate: string;

  @Column({ type: "date", nullable: true })
  paidDate: string | null;

  @Column({ type: "enum", enum: ["pending", "paid", "overdue"] })
  status: "pending" | "paid" | "overdue";

  @CreateDateColumn()
  createdAt: Date;
}
