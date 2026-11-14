import { Controller, Get, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { AcademicActivityService } from "./academic-activity.service";

@Controller("academic-activities")
@UseGuards(JwtGuard, RoleGuard)
@Roles("admin")
export class AcademicActivityController {
  constructor(private readonly activityService: AcademicActivityService) {}

  @Get()
  getActivities() {
    return this.activityService.getActivities();
  }
}
