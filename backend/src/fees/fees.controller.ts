import {
  Body, Controller, Delete, ForbiddenException, Get,
  Param, Post, Put, Req, UseGuards,
} from "@nestjs/common";
import { Request } from "express";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { CreateFeeDto } from "./dto/create-fee.dto";
import { UpdateFeeDto } from "./dto/update-fee.dto";
import { FeesService } from "./fees.service";

@Controller("fees")
@UseGuards(JwtGuard, RoleGuard)
export class FeesController {
  constructor(private readonly feesService: FeesService) {}

  @Get()
  async getFees(@Req() req: Request & { user: any }) {
    if (req.user.role === "student") {
      const studentId = await this.feesService.getStudentIdForUser(req.user.id);
      return this.feesService.getFeeByStudent(studentId);
    }
    return this.feesService.getAllFees();
  }

  /** Overview: all active students with fee summary */
  @Roles("admin")
  @Get("overview")
  getOverview() {
    return this.feesService.getStudentFeeOverview();
  }

  @Get("student/:id")
  async getFeesByStudent(@Param("id") id: string, @Req() req: Request & { user: any }) {
    if (req.user.role === "student") {
      const studentId = await this.feesService.getStudentIdForUser(req.user.id);
      if (studentId !== id) throw new ForbiddenException();
    }
    return this.feesService.getFeeByStudent(id);
  }

  @Get("student/:id/total")
  async getTotalOutstanding(@Param("id") id: string, @Req() req: Request & { user: any }) {
    if (req.user.role === "student") {
      const studentId = await this.feesService.getStudentIdForUser(req.user.id);
      if (studentId !== id) throw new ForbiddenException();
    }
    return this.feesService.getTotalOutstanding(id);
  }

  @Roles("admin")
  @Post()
  createFee(@Body() dto: CreateFeeDto) {
    return this.feesService.createOrUpdateFee(dto);
  }

  @Roles("admin")
  @Put(":id")
  updateFee(@Param("id") id: string, @Body() dto: UpdateFeeDto) {
    return this.feesService.updateFee(id, dto);
  }

  /** Mark specific fee as paid */
  @Roles("admin")
  @Put(":id/mark-paid")
  markPaid(@Param("id") id: string) {
    return this.feesService.markPaid(id);
  }

  /** Mark oldest unpaid fee for a student */
  @Roles("admin")
  @Put("student/:id/mark-paid")
  markOldestUnpaid(@Param("id") id: string) {
    return this.feesService.markOldestUnpaid(id);
  }

  @Roles("admin")
  @Delete(":id")
  deleteFee(@Param("id") id: string) {
    return this.feesService.deleteFee(id);
  }
}
