import { Body, Controller, Get, Param, Post, Put, Req, UseGuards } from "@nestjs/common";
import { Request } from "express";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { ChangePasswordDto } from "./dto/change-password.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { UsersService } from "./users.service";

@Controller("users")
@UseGuards(JwtGuard, RoleGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("profile")
  async getProfile(@Req() req: Request & { user: any }) {
    const user = await this.usersService.getUserById(req.user["id"]);
    return { id: user.id, email: user.email, role: user.role, name: user.name };
  }

  @Put("profile")
  updateProfile(@Req() req: Request & { user: any }, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(req.user["id"], dto);
  }

  @Post("change-password")
  changePassword(@Req() req: Request & { user: any }, @Body() dto: ChangePasswordDto) {
    return this.usersService.changePassword(req.user["id"], dto.oldPassword, dto.newPassword);
  }

  @Roles("admin")
  @Get(":id")
  getUser(@Param("id") id: string) {
    return this.usersService.getUserById(id);
  }
}
