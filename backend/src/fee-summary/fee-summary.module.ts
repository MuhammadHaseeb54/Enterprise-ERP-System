import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Fee } from "../fees/entities/fee.entity";
import { FeeSummaryController } from "./fee-summary.controller";
import { FeeSummaryService } from "./fee-summary.service";

@Module({
  imports: [TypeOrmModule.forFeature([Fee])],
  controllers: [FeeSummaryController],
  providers: [FeeSummaryService],
})
export class FeeSummaryModule {}
