import { Controller, Get, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { FeeSummaryService } from "./fee-summary.service";

@Controller("fee-summary")
@UseGuards(JwtGuard, RoleGuard)
@Roles("admin")
export class FeeSummaryController {
  constructor(private readonly feeSummaryService: FeeSummaryService) {}

  @Get()
  getSummary() {
    return this.feeSummaryService.getSummary();
  }
}
