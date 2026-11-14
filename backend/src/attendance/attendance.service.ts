import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Student } from "../students/entities/student.entity";
import { Teacher } from "../teachers/entities/teacher.entity";
import { Attendance } from "./entities/attendance.entity";
import { MarkAttendanceDto } from "./dto/mark-attendance.dto";
import { UpdateAttendanceDto } from "./dto/update-attendance.dto";

@Injectable()
export class AttendanceService {
  constructor(
    @InjectRepository(Attendance) private readonly attendanceRepo: Repository<Attendance>,
    @InjectRepository(Student) private readonly studentRepo: Repository<Student>,
    @InjectRepository(Teacher) private readonly teacherRepo: Repository<Teacher>,
  ) {}

  async getStudentIdForUser(userId: string) {
    const student = await this.studentRepo.findOne({ where: { userId } });
    if (!student) {
      throw new NotFoundException("Student profile not found");
    }
    return student.id;
  }

  async getTeacherIdForUser(userId: string) {
    const teacher = await this.teacherRepo.findOne({ where: { userId } });
    if (!teacher) {
      throw new NotFoundException("Teacher profile not found");
    }
    return teacher.id;
  }

  async markAttendance(dto: MarkAttendanceDto) {
    if (!dto.studentId && !dto.teacherId) {
      throw new BadRequestException("Must provide studentId or teacherId");
    }
    const existing = await this.attendanceRepo.findOne({
      where: dto.studentId ? { studentId: dto.studentId, date: dto.date } : { teacherId: dto.teacherId, date: dto.date },
    });

    if (existing) {
      existing.status = dto.status;
      existing.reason = dto.reason ?? existing.reason;
      existing.remarks = dto.remarks ?? existing.remarks;
      return this.attendanceRepo.save(existing);
    }

    const record = this.attendanceRepo.create({
      studentId: dto.studentId ?? null,
      teacherId: dto.teacherId ?? null,
      date: dto.date,
      status: dto.status,
      reason: dto.reason ?? null,
      remarks: dto.remarks ?? null,
    });
    return this.attendanceRepo.save(record);
  }

  async getAttendanceByStudent(studentId: string) {
    return this.attendanceRepo.find({
      where: { studentId },
      order: { date: "DESC" },
    });
  }

  async getAttendanceByTeacher(teacherId: string) {
    return this.attendanceRepo.find({
      where: { teacherId },
      order: { date: "DESC" },
    });
  }

  async getAllAttendance() {
    return this.attendanceRepo.find({ order: { date: "DESC" }, relations: ["student", "student.user", "teacher", "teacher.user"] });
  }

  async getAttendanceByDate(date: string) {
    return this.attendanceRepo.find({ where: { date }, relations: ["student", "student.user", "teacher", "teacher.user"] });
  }

  async bulkMarkAttendance(date: string, entries: Array<{ studentId?: string; teacherId?: string; status: "present" | "absent" | "leave" | "late"; reason?: string; remarks?: string }>) {
    const results: Attendance[] = [];
    for (const entry of entries) {
      results.push(await this.markAttendance({ date, ...(entry as any) }));
    }
    return results;
  }

  async updateAttendance(id: string, dto: UpdateAttendanceDto) {
    const record = await this.attendanceRepo.findOne({ where: { id } });
    if (!record) {
      throw new NotFoundException("Attendance record not found");
    }

    if (dto.status) record.status = dto.status;
    if (dto.reason !== undefined) record.reason = dto.reason;
    if (dto.remarks !== undefined) record.remarks = dto.remarks;
    return this.attendanceRepo.save(record);
  }

  async deleteAttendance(id: string) {
    const record = await this.attendanceRepo.findOne({ where: { id } });
    if (!record) {
      throw new NotFoundException("Attendance record not found");
    }

    await this.attendanceRepo.delete(id);
    return { message: "Attendance record deleted" };
  }

  async getAttendancePercentage(studentId: string) {
    const records = await this.getAttendanceByStudent(studentId);
    if (records.length === 0) {
      return { percentage: 0, total: 0, present: 0 };
    }

    const present = records.filter((r) => r.status === "present").length;
    const total = records.length;
    const percentage = Math.round((present / total) * 100);

    return { percentage, total, present };
  }
}

