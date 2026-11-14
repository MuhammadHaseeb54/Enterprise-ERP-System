import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { Request } from "express";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { CreateTeacherDto } from "./dto/create-teacher.dto";
import { UpdateTeacherDto } from "./dto/update-teacher.dto";
import { TeachersService } from "./teachers.service";

@Controller("teachers")
@UseGuards(JwtGuard, RoleGuard)
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Roles("teacher")
  @Get("me")
  getMe(@Req() req: Request & { user: any }) {
    return this.teachersService.getTeacherByUserId(req.user["id"]);
  }

  @Roles("teacher")
  @Put("me")
  updateMe(@Req() req: Request & { user: any }, @Body() dto: UpdateTeacherDto) {
    return this.teachersService.updateTeacherByUserId(req.user["id"], dto);
  }

  @Roles("admin")
  @Get()
  getAll() {
    return this.teachersService.getAllTeachers();
  }

  @Roles("admin")
  @Get(":id")
  getById(@Param("id") id: string) {
    return this.teachersService.getTeacherById(id);
  }

  @Roles("admin")
  @Post()
  create(@Body() dto: CreateTeacherDto) {
    return this.teachersService.createTeacher(dto);
  }

  @Roles("admin")
  @Put(":id")
  update(@Param("id") id: string, @Body() dto: UpdateTeacherDto) {
    return this.teachersService.updateTeacher(id, dto);
  }

  @Roles("admin")
  @Delete(":id")
  delete(@Param("id") id: string) {
    return this.teachersService.deleteTeacher(id);
  }
}
