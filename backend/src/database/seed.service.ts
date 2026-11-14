import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "../users/entities/user.entity";
import { Student } from "../students/entities/student.entity";
import { Fee } from "../fees/entities/fee.entity";
import { Alert } from "../alerts/entities/alert.entity";
import { Exam } from "../exams/entities/exam.entity";
import { Payment } from "../payments/entities/payment.entity";
import { Result } from "../results/entities/result.entity";
import * as bcrypt from "bcryptjs";

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Student) private readonly studentRepo: Repository<Student>,
    @InjectRepository(Fee) private readonly feeRepo: Repository<Fee>,
    @InjectRepository(Alert) private readonly alertRepo: Repository<Alert>,
    @InjectRepository(Exam) private readonly examRepo: Repository<Exam>,
    @InjectRepository(Payment) private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(Result) private readonly resultRepo: Repository<Result>,
  ) {}

  async onApplicationBootstrap() {
    await this.seedAdmin();
    await this.seedDashboardData();
  }

  private async seedAdmin() {
    const email = "admin@gmail.com";

    const existing = await this.userRepo.findOne({ where: { email } });

    if (existing) {
      this.logger.log(`Admin user already exists: ${email}`);
      return;
    }

    const hashedPassword = await bcrypt.hash("admin", 10);

    const admin = this.userRepo.create({
      email,
      password: hashedPassword,
      name: "Admin",
      role: "admin",
      isEmailVerified: true,          // skip email verification for seed user
      emailVerificationToken: null,
      emailVerificationTokenExpires: null,
    });

    await this.userRepo.save(admin);
    this.logger.log(`✅ Admin user seeded successfully: ${email}`);
  }

  private async seedDashboardData() {
    const existingAlerts = await this.alertRepo.count();
    if (existingAlerts === 0) {
      const overdueCount = await this.feeRepo.count({ where: { status: "overdue" } });
      if (overdueCount > 0) {
        await this.alertRepo.save(
          this.alertRepo.create({
            type: "critical",
            title: "Overdue fees",
            count: overdueCount,
            actionText: "students",
          }),
        );
      } else {
        await this.alertRepo.save(
          this.alertRepo.create({
            type: "success",
            title: "System status",
            count: 0,
            actionText: "all clear",
          }),
        );
      }
    }

    const existingExams = await this.examRepo.count();
    if (existingExams === 0) {
      const today = new Date();
      const toDate = (offset: number) => {
        const date = new Date(today);
        date.setDate(date.getDate() + offset);
        return date.toISOString().slice(0, 10);
      };

      await this.examRepo.save([
        this.examRepo.create({ title: "Math Weekly Test", scheduledDate: toDate(-1), status: "completed" }),
        this.examRepo.create({ title: "Science Quiz", scheduledDate: toDate(1), status: "scheduled" }),
        this.examRepo.create({ title: "English Assessment", scheduledDate: toDate(3), status: "scheduled" }),
        this.examRepo.create({ title: "History Midterm", scheduledDate: toDate(5), status: "scheduled" }),
      ]);
    }

    // Results are created through the UI grade-entry workflow (require real examId + studentId FKs)

    const existingPayments = await this.paymentRepo.count();
    if (existingPayments === 0) {
      const students = await this.studentRepo.find({ relations: ["user"] });
      const paidFees = await this.feeRepo.find({ where: { status: "paid" } });

      if (paidFees.length > 0) {
        const studentMap = new Map(students.map((student) => [student.id, student.user?.name || "Student"]));
        const payments = paidFees.slice(0, 8).map((fee) =>
          this.paymentRepo.create({
            studentId: fee.studentId,
            studentName: studentMap.get(fee.studentId) || "Student",
            amount: fee.amount,
            paidAt: (fee.paidDate ?? fee.dueDate ?? new Date().toISOString().slice(0, 10)) as string,
            monthLabel: (fee.dueDate || fee.monthYear || "").slice(0, 7),
            method: "cash",
          }),
        );
        await this.paymentRepo.save(payments);
      } else {
        // Fallback payment removed to avoid showing fake revenue.
      }
    }
  }
}
