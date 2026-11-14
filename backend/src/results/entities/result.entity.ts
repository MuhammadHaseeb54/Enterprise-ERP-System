import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Exam } from "../../exams/entities/exam.entity";
import { Student } from "../../students/entities/student.entity";

@Entity({ name: "results" })
export class Result {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  examId: string;

  @ManyToOne(() => Exam, { onDelete: "CASCADE" })
  exam: Exam;

  @Column()
  studentId: string;

  @ManyToOne(() => Student, { onDelete: "CASCADE" })
  student: Student;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  score: number | null;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  totalMarks: number | null;

  @Column({ type: "decimal", precision: 5, scale: 2, nullable: true })
  percentage: number | null;

  @Column({ type: "varchar", nullable: true })
  grade: string | null;

  @Column({ type: "enum", enum: ["pending", "published"], default: "pending" })
  status: "pending" | "published";

  @Column({ type: "date", nullable: true })
  publishedAt: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
