import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity({ name: "alerts" })
export class Alert {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "enum", enum: ["critical", "warning", "info", "success"] })
  type: "critical" | "warning" | "info" | "success";

  @Column()
  title: string;

  @Column({ type: "int", default: 0 })
  count: number;

  @Column({ type: "varchar", nullable: true })
  actionText: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
