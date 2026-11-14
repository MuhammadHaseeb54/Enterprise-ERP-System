import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Teacher } from "../../teachers/entities/teacher.entity";

@Entity({ name: "exams" })
export class Exam {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  title: string;

  @Column({ type: "date" })
  scheduledDate: string;

  @Column({ type: "enum", enum: ["scheduled", "completed", "cancelled"], default: "scheduled" })
  status: "scheduled" | "completed" | "cancelled";

  @Column({ type: "varchar", nullable: true })
  subject: string | null;

  @Column({ type: "varchar", nullable: true })
  type: string | null;

  @Column({ type: "int", nullable: true })
  totalMarks: number | null;

  @Column({ type: "varchar", nullable: true })
  assignedBatch: string | null;

  @Column({ type: "varchar", nullable: true })
  assignedClassroom: string | null;

  @Column({ type: "simple-array", nullable: true })
  assignedStudentIds: string[] | null;

  @Column({ type: "varchar", nullable: true })
  teacherId: string | null;

  @ManyToOne(() => Teacher, { nullable: true, onDelete: "SET NULL" })
  teacher: Teacher | null;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
