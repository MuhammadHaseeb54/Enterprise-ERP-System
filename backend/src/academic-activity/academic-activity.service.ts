import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Between, Repository } from "typeorm";
import { Exam } from "../exams/entities/exam.entity";
import { Result } from "../results/entities/result.entity";

@Injectable()
export class AcademicActivityService {
  constructor(
    @InjectRepository(Exam) private readonly examRepo: Repository<Exam>,
    @InjectRepository(Result) private readonly resultRepo: Repository<Result>,
  ) {}

  async getActivities() {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const weekStart = new Date(today.getFullYear(), today.getMonth(), diff);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const weekStartIso = weekStart.toISOString().slice(0, 10);
    const weekEndIso = weekEnd.toISOString().slice(0, 10);
    const todayIso = today.toISOString().slice(0, 10);

    const [testsThisWeek, pendingGrading, resultsPublished, upcomingExams] = await Promise.all([
      this.examRepo.count({ where: { scheduledDate: Between(weekStartIso, weekEndIso) } }),
      this.resultRepo.count({ where: { status: "pending" } }),
      this.resultRepo.count({ where: { status: "published" } }),
      this.examRepo.count({ where: { scheduledDate: Between(todayIso, "9999-12-31") } }),
    ]);

    return [
      { id: "testsThisWeek", key: "testsThisWeek", label: "Tests This Week", count: testsThisWeek },
      { id: "pendingGrading", key: "pendingGrading", label: "Pending Grading", count: pendingGrading },
      { id: "resultsPublished", key: "resultsPublished", label: "Results Published", count: resultsPublished },
      { id: "upcomingExams", key: "upcomingExams", label: "Upcoming Exams", count: upcomingExams },
    ];
  }
}
