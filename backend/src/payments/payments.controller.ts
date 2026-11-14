import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../auth/jwt.guard";
import { RoleGuard } from "../auth/role.guard";
import { Roles } from "../auth/roles.decorator";
import { PaymentsService } from "./payments.service";

@Controller("payments")
@UseGuards(JwtGuard, RoleGuard)
@Roles("admin")
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get("recent")
  getRecent(@Query("limit") limit?: string) {
    const parsed = limit ? Number(limit) : 5;
    return this.paymentsService.getRecent(Number.isNaN(parsed) ? 5 : parsed);
  }

  @Get()
  getAll() {
    return this.paymentsService.getAll();
  }
}
