import { Body, Controller, Delete, ForbiddenException, Get, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { Request } from "express";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { ResultsService } from "./results.service";
import { CreateResultDto } from "./dto/create-result.dto";
import { UpdateResultDto } from "./dto/update-result.dto";

@Controller("results")
@UseGuards(JwtGuard, RoleGuard)
export class ResultsController {
  constructor(private readonly resultsService: ResultsService) {}

  @Get()
  async getAll(@Req() req: Request & { user: any }) {
    const user = req.user;
    if (user.role === "student") {
      const studentId = await this.resultsService.getStudentIdForUser(user.id);
      return this.resultsService.getByStudent(studentId);
    }
    return this.resultsService.getAll();
  }

  @Get("student/:id")
  async getByStudent(@Param("id") id: string, @Req() req: Request & { user: any }) {
    const user = req.user;
    if (user.role === "student") {
      const studentId = await this.resultsService.getStudentIdForUser(user.id);
      if (studentId !== id) throw new ForbiddenException();
    }
    return this.resultsService.getByStudent(id);
  }

  @Get(":id")
  getById(@Param("id") id: string) {
    return this.resultsService.getById(id);
  }

  @Roles("admin", "teacher")
  @Post()
  create(@Body() dto: CreateResultDto) {
    return this.resultsService.create(dto);
  }

  @Roles("admin", "teacher")
  @Post("bulk")
  bulkCreate(@Body() body: { examId: string; entries: Array<{ studentId: string; score?: number }> }) {
    return this.resultsService.bulkCreate(body.examId, body.entries);
  }

  @Roles("admin", "teacher")
  @Post("publish/:examId")
  publishExamResults(@Param("examId") examId: string) {
    return this.resultsService.publishExamResults(examId);
  }

  @Roles("admin", "teacher")
  @Put(":id")
  update(@Param("id") id: string, @Body() dto: UpdateResultDto) {
    return this.resultsService.update(id, dto);
  }

  @Roles("admin")
  @Delete(":id")
  delete(@Param("id") id: string) {
    return this.resultsService.delete(id);
  }
}
