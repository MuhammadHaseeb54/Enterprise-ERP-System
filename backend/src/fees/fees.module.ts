import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Student } from "../students/entities/student.entity";
import { Fee } from "./entities/fee.entity";
import { FeesController } from "./fees.controller";
import { FeesService } from "./fees.service";

@Module({
  imports: [TypeOrmModule.forFeature([Fee, Student])],
  controllers: [FeesController],
  providers: [FeesService],
  exports: [FeesService],
})
export class FeesModule {}
