import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Attendance } from "../attendance/entities/attendance.entity";
import { Fee } from "../fees/entities/fee.entity";
import { Student } from "../students/entities/student.entity";
import { Teacher } from "../teachers/entities/teacher.entity";
import { Exam } from "../exams/entities/exam.entity";
import { Result } from "../results/entities/result.entity";

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Attendance) private readonly attendanceRepo: Repository<Attendance>,
    @InjectRepository(Fee) private readonly feeRepo: Repository<Fee>,
    @InjectRepository(Student) private readonly studentRepo: Repository<Student>,
    @InjectRepository(Teacher) private readonly teacherRepo: Repository<Teacher>,
    @InjectRepository(Exam) private readonly examRepo: Repository<Exam>,
    @InjectRepository(Result) private readonly resultRepo: Repository<Result>,
  ) {}

  async getSummary() {
    const [students, teachers, fees, attendance, exams, results] = await Promise.all([
      this.studentRepo.count(),
      this.teacherRepo.count(),
      this.feeRepo.find(),
      this.attendanceRepo.find(),
      this.examRepo.find(),
      this.resultRepo.find(),
    ]);

    const paidFees = fees.filter((f) => f.status === "paid").length;
    const pendingFees = fees.filter((f) => f.status === "pending").length;
    const overdueFees = fees.filter((f) => f.status === "overdue").length;
    const totalRevenue = fees.filter((f) => f.status === "paid").reduce((sum, f) => sum + Number(f.amount), 0);
    const pendingRevenue = fees.filter((f) => f.status !== "paid").reduce((sum, f) => sum + Number(f.amount), 0);

    const presentCount = attendance.filter((a) => a.status === "present").length;
    const absentCount = attendance.filter((a) => a.status === "absent").length;
    const leaveCount = attendance.filter((a) => a.status === "leave").length;
    const attendancePct = attendance.length ? Math.round((presentCount / attendance.length) * 100) : 0;

    const passCount = results.filter((r) => r.percentage !== null && r.percentage >= 40).length;
    const failCount = results.filter((r) => r.percentage !== null && r.percentage < 40).length;

    return {
      students,
      teachers,
      fees: { total: fees.length, paid: paidFees, pending: pendingFees, overdue: overdueFees },
      revenue: { collected: totalRevenue, outstanding: pendingRevenue },
      attendance: { total: attendance.length, present: presentCount, absent: absentCount, leave: leaveCount, percentage: attendancePct },
      exams: exams.length,
      results: { total: results.length, pass: passCount, fail: failCount },
    };
  }

  async getAttendanceReport(startDate: string, endDate: string, studentId?: string) {
    const records = await this.attendanceRepo.find({ where: studentId ? { studentId } : {} });

    const data = records.filter((record) => {
      return record.date >= startDate && record.date <= endDate;
    });

    const csv = this.toCsv(["studentId", "date", "status"], data as any);
    return { data, csv };
  }

  async getFeeReport(month?: number, year?: number) {
    const fees = await this.feeRepo.find({ relations: ["student", "student.user"] });

    const data = fees.filter((fee) => {
      if (!month || !year) return true;
      const dateStr = fee.monthYear ? `${fee.monthYear}-01` : fee.dueDate;
      if (!dateStr) return false;
      const date = new Date(dateStr);
      return date.getMonth() + 1 === month && date.getFullYear() === year;
    });

    const csv = this.toCsv(["studentId", "amount", "dueDate", "status"], data as any);
    return { data, csv };
  }

  async getStudentPerformance() {
    const students = await this.studentRepo.find({ relations: ["user"] });
    const attendance = await this.attendanceRepo.find();
    const fees = await this.feeRepo.find();
    const results = await this.resultRepo.find();

    const data = students.map((student) => {
      const studentAttendance = attendance.filter((a) => a.studentId === student.id);
      const present = studentAttendance.filter((a) => a.status === "present").length;
      const attendancePct = studentAttendance.length
        ? Math.round((present / studentAttendance.length) * 100)
        : 0;

      const studentFees = fees.filter((fee) => fee.studentId === student.id);
      const hasPendingFees = studentFees.some((fee) => fee.status !== "paid");

      const studentResults = results.filter((r) => r.studentId === student.id);
      const avgScore = studentResults.length
        ? studentResults.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / studentResults.length
        : null;

      return {
        studentId: student.id,
        studentName: student.fullName ?? student.user?.name ?? "Unknown",
        batch: student.batch,
        rollNumber: student.rollNumber,
        attendancePct,
        hasPendingFees,
        avgScore: avgScore !== null ? Math.round(avgScore) : null,
      };
    });

    return { data };
  }

  exportAsJSON(reportType: string, data: unknown) {
    return { reportType, data };
  }

  private toCsv(headers: string[], rows: Array<Record<string, unknown>>) {
    const headerRow = headers.join(",");
    const body = rows
      .map((row) => headers.map((key) => String(row[key] ?? "")).join(","))
      .join("\n");

    return `${headerRow}\n${body}`;
  }
}
