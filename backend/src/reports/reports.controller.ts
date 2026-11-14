import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { ReportsService } from "./reports.service";

@Controller("reports")
@UseGuards(JwtGuard, RoleGuard)
@Roles("admin")
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get("summary")
  getSummary() {
    return this.reportsService.getSummary();
  }

  @Get("attendance")
  getAttendanceReport(
    @Query("startDate") startDate: string,
    @Query("endDate") endDate: string,
    @Query("studentId") studentId?: string,
  ) {
    return this.reportsService.getAttendanceReport(startDate, endDate, studentId);
  }

  @Get("fees")
  getFeeReport(@Query("month") month?: string, @Query("year") year?: string) {
    const parsedMonth = month ? Number(month) : undefined;
    const parsedYear = year ? Number(year) : undefined;
    return this.reportsService.getFeeReport(parsedMonth, parsedYear);
  }

  @Get("performance")
  getPerformanceReport() {
    return this.reportsService.getStudentPerformance();
  }

  @Get("download/:type")
  async download(@Param("type") type: string, @Query("startDate") startDate?: string, @Query("endDate") endDate?: string) {
    if (type === "attendance" && startDate && endDate) {
      return this.reportsService.getAttendanceReport(startDate, endDate);
    }

    if (type === "fees") {
      return this.reportsService.getFeeReport();
    }

    return this.reportsService.getStudentPerformance();
  }
}
