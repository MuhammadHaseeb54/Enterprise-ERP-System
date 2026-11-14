import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity({ name: "academic_activity" })
export class AcademicActivity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  key: string;

  @Column()
  label: string;

  @Column({ type: "int", default: 0 })
  count: number;

  @CreateDateColumn()
  createdAt: Date;
}
