import { Body, Controller, Delete, ForbiddenException, Get, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { Request } from "express";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { SalariesService } from "./salaries.service";

@Controller("salaries")
@UseGuards(JwtGuard, RoleGuard)
export class SalariesController {
  constructor(private readonly salariesService: SalariesService) {}

  @Roles("admin", "teacher")
  @Get()
  async getSalaries(@Req() req: Request & { user: any }) {
    const user = req.user;
    if (user.role === "teacher") {
      const teacherId = await this.salariesService.getTeacherIdForUser(user.id);
      return this.salariesService.getSalaryByTeacher(teacherId);
    }
    return this.salariesService.getAllSalaries();
  }

  @Roles("admin")
  @Get("teacher/:id")
  getSalaryByTeacher(@Param("id") id: string) {
    return this.salariesService.getSalaryByTeacher(id);
  }

  @Roles("admin")
  @Post()
  createSalary(@Body() dto: { teacherId: string; amount: number; dueDate: string }) {
    if (dto.amount < 0) throw new ForbiddenException("Amount cannot be negative");
    return this.salariesService.createSalary(dto);
  }

  @Roles("admin")
  @Put(":id")
  updateSalary(@Param("id") id: string, @Body() dto: { status: "pending" | "paid" | "overdue"; paidDate?: string }) {
    return this.salariesService.updateSalaryStatus(id, dto);
  }

  @Roles("admin")
  @Delete(":id")
  deleteSalary(@Param("id") id: string) {
    return this.salariesService.deleteSalary(id);
  }
}
