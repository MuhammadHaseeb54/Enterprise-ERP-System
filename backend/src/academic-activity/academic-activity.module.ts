import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AcademicActivityController } from "./academic-activity.controller";
import { AcademicActivityService } from "./academic-activity.service";
import { Exam } from "../exams/entities/exam.entity";
import { Result } from "../results/entities/result.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Exam, Result])],
  controllers: [AcademicActivityController],
  providers: [AcademicActivityService],
})
export class AcademicActivityModule {}
