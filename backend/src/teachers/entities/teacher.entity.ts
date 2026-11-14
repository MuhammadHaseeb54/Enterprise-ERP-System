import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";

@Entity({ name: "teachers" })
export class Teacher {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @OneToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user: User;

  @Column({ type: "varchar" })
  userId: string;

  @Column({ type: "varchar", nullable: true })
  personalEmail: string | null;

  @Column({ type: "varchar", nullable: true })
  phone: string | null;

  @Column({ type: "date", nullable: true })
  dob: string | null;

  @Column({ type: "varchar", nullable: true })
  nationalId: string | null;

  @Column({ type: "varchar", nullable: true })
  address: string | null;

  @Column({ type: "varchar", nullable: true })
  subjects: string | null;

  @Column({ type: "text", nullable: true })
  image: string | null;

  @Column({ type: "date", nullable: true })
  joiningDate: string | null;

  @Column({ type: "date", nullable: true })
  contractEndDate: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  monthlySalary: number;

  @Column({ type: "enum", enum: ["Joined", "Left", "On Leave"], default: "Joined" })
  status: "Joined" | "Left" | "On Leave";

  @Column({ type: "simple-array", nullable: true })
  assignedClassrooms: string[] | null;

  @Column({ type: "simple-array", nullable: true })
  assignedBatches: string[] | null;

  @CreateDateColumn()
  createdAt: Date;
}
