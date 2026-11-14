import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ExamsController } from "./exams.controller";
import { ExamsService } from "./exams.service";
import { Exam } from "./entities/exam.entity";
import { Student } from "../students/entities/student.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Exam, Student])],
  controllers: [ExamsController],
  providers: [ExamsService],
  exports: [TypeOrmModule],
})
export class ExamsModule {}
