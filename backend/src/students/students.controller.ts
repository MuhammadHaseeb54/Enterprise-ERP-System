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
import { CreateStudentDto } from "./dto/create-student.dto";
import { UpdateStudentDto } from "./dto/update-student.dto";
import { StudentsService } from "./students.service";

@Controller("students")
@UseGuards(JwtGuard, RoleGuard)
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Roles("admin")
  @Get()
  getAll() {
    return this.studentsService.getAllStudents();
  }

  @Roles("admin")
  @Get("search")
  search(
    @Query("query") query = "",
    @Query("page") page = "1",
    @Query("limit") limit = "10",
  ) {
    const normalizedQuery = query.trim();
    const normalizedPage = Math.max(Number(page) || 1, 1);
    const normalizedLimit = Math.max(Number(limit) || 10, 1);

    if (!normalizedQuery) {
      return {
        items: [],
        total: 0,
        page: normalizedPage,
        limit: normalizedLimit,
      };
    }

    return this.studentsService.searchStudents(
      normalizedQuery,
      normalizedPage,
      normalizedLimit,
    );
  }

  @Roles("student")
  @Get("me")
  getMe(@Req() req: Request & { user: any }) {
    return this.studentsService.getStudentByUserId(req.user["id"]);
  }

  @Roles("student")
  @Put("me")
  updateMe(@Req() req: Request & { user: any }, @Body() dto: any) {
    return this.studentsService.updateStudentSelf(req.user["id"], dto);
  }

  @Get(":id")
  async getById(@Param("id") id: string, @Req() req: Request & { user: any }) {
    const user = req.user;
    if (user.role === "student") {
      const student = await this.studentsService.getStudentById(id);
      if (student.userId !== user.id) {
        throw new ForbiddenException();
      }
    }

    return this.studentsService.getStudentById(id);
  }

  @Roles("admin")
  @Post()
  create(@Body() dto: CreateStudentDto) {
    return this.studentsService.createStudent(dto);
  }

  @Roles("admin")
  @Put(":id")
  update(@Param("id") id: string, @Body() dto: UpdateStudentDto) {
    return this.studentsService.updateStudent(id, dto);
  }

  @Roles("admin")
  @Delete(":id")
  delete(@Param("id") id: string) {
    return this.studentsService.deleteStudent(id);
  }
}
