import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Attendance } from "../attendance/entities/attendance.entity";
import { Fee } from "../fees/entities/fee.entity";
import { Student } from "../students/entities/student.entity";
import { Teacher } from "../teachers/entities/teacher.entity";
import { Exam } from "../exams/entities/exam.entity";
import { Result } from "../results/entities/result.entity";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";

@Module({
  imports: [TypeOrmModule.forFeature([Attendance, Fee, Student, Teacher, Exam, Result])],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
