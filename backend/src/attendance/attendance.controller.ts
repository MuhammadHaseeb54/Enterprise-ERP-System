import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { Request } from "express";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { MarkAttendanceDto } from "./dto/mark-attendance.dto";
import { UpdateAttendanceDto } from "./dto/update-attendance.dto";
import { AttendanceService } from "./attendance.service";

@Controller("attendance")
@UseGuards(JwtGuard, RoleGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get()
  async getAttendance(@Req() req: Request & { user: any }, @Query("date") date?: string) {
    const user = req.user;

    if (user.role === "student") {
      const studentId = await this.attendanceService.getStudentIdForUser(user.id);
      return this.attendanceService.getAttendanceByStudent(studentId);
    }
    if (user.role === "teacher") {
      const teacherId = await this.attendanceService.getTeacherIdForUser(user.id);
      return this.attendanceService.getAttendanceByTeacher(teacherId);
    }

    if (date) {
      return this.attendanceService.getAttendanceByDate(date);
    }

    return this.attendanceService.getAllAttendance();
  }

  @Get("student/:id")
  async getAttendanceByStudent(@Param("id") id: string, @Req() req: Request & { user: any }) {
    const user = req.user;
    if (user.role === "student") {
      const studentId = await this.attendanceService.getStudentIdForUser(user.id);
      if (studentId !== id) {
        throw new ForbiddenException();
      }
    }
    return this.attendanceService.getAttendanceByStudent(id);
  }

  @Get("teacher/:id")
  async getAttendanceByTeacher(@Param("id") id: string, @Req() req: Request & { user: any }) {
    const user = req.user;
    if (user.role === "teacher") {
      const teacherId = await this.attendanceService.getTeacherIdForUser(user.id);
      if (teacherId !== id) {
        throw new ForbiddenException();
      }
    }
    return this.attendanceService.getAttendanceByTeacher(id);
  }

  @Roles("admin", "teacher")
  @Post()
  markAttendance(@Body() dto: MarkAttendanceDto) {
    return this.attendanceService.markAttendance(dto);
  }

  @Roles("admin", "teacher")
  @Post("bulk")
  bulkMarkAttendance(@Body() body: { date: string; entries: Array<{ studentId?: string; teacherId?: string; status: "present" | "absent" | "leave" | "late"; reason?: string; remarks?: string }> }) {
    return this.attendanceService.bulkMarkAttendance(body.date, body.entries);
  }

  @Roles("admin", "teacher")
  @Put(":id")
  updateAttendance(@Param("id") id: string, @Body() dto: UpdateAttendanceDto) {
    return this.attendanceService.updateAttendance(id, dto);
  }

  @Roles("admin", "teacher")
  @Delete(":id")
  deleteAttendance(@Param("id") id: string) {
    return this.attendanceService.deleteAttendance(id);
  }

  @Get("student/:id/percentage")
  async getAttendancePercentage(@Param("id") id: string, @Req() req: Request & { user: any }) {
    const user = req.user;
    if (user.role === "student") {
      const studentId = await this.attendanceService.getStudentIdForUser(user.id);
      if (studentId !== id) {
        throw new ForbiddenException();
      }
    }
    return this.attendanceService.getAttendancePercentage(id);
  }
}
