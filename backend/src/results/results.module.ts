import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ResultsController } from "./results.controller";
import { ResultsService } from "./results.service";
import { Result } from "./entities/result.entity";
import { Exam } from "../exams/entities/exam.entity";
import { Student } from "../students/entities/student.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Result, Exam, Student])],
  controllers: [ResultsController],
  providers: [ResultsService],
  exports: [TypeOrmModule],
})
export class ResultsModule {}
