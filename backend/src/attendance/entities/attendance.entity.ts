import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { Student } from "../../students/entities/student.entity";
import { Teacher } from "../../teachers/entities/teacher.entity";

@Entity({ name: "attendance" })
export class Attendance {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Student, { onDelete: "CASCADE", nullable: true })
  student: Student;

  @Column({ type: "varchar", nullable: true })
  studentId: string | null;

  @ManyToOne(() => Teacher, { onDelete: "CASCADE", nullable: true })
  teacher: Teacher;

  @Column({ type: "varchar", nullable: true })
  teacherId: string | null;

  @Column({ type: "date" })
  date: string;

  @Column({ type: "enum", enum: ["present", "absent", "leave", "late"] })
  status: "present" | "absent" | "leave" | "late";

  @Column({ type: "varchar", nullable: true })
  reason: string | null;

  @Column({ type: "varchar", nullable: true })
  remarks: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
