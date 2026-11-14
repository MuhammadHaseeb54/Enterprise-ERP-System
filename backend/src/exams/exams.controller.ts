import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { ExamsService } from "./exams.service";
import { CreateExamDto } from "./dto/create-exam.dto";
import { UpdateExamDto } from "./dto/update-exam.dto";

@Controller("exams")
@UseGuards(JwtGuard, RoleGuard)
export class ExamsController {
  constructor(private readonly examsService: ExamsService) {}

  @Get()
  getAll() {
    return this.examsService.getAll();
  }

  @Get(":id")
  getById(@Param("id") id: string) {
    return this.examsService.getById(id);
  }

  @Get(":id/students")
  getAssignedStudents(@Param("id") id: string) {
    return this.examsService.getAssignedStudents(id);
  }

  @Roles("admin", "teacher")
  @Post()
  create(@Body() dto: CreateExamDto) {
    return this.examsService.create(dto);
  }

  @Roles("admin", "teacher")
  @Put(":id")
  update(@Param("id") id: string, @Body() dto: UpdateExamDto) {
    return this.examsService.update(id, dto);
  }

  @Roles("admin")
  @Delete(":id")
  delete(@Param("id") id: string) {
    return this.examsService.delete(id);
  }
}
