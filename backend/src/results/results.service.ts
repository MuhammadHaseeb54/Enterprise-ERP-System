import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Result } from "./entities/result.entity";
import { Exam } from "../exams/entities/exam.entity";
import { Student } from "../students/entities/student.entity";
import { CreateResultDto } from "./dto/create-result.dto";
import { UpdateResultDto } from "./dto/update-result.dto";

@Injectable()
export class ResultsService {
  constructor(
    @InjectRepository(Result) private readonly resultRepo: Repository<Result>,
    @InjectRepository(Exam) private readonly examRepo: Repository<Exam>,
    @InjectRepository(Student) private readonly studentRepo: Repository<Student>,
  ) {}

  getAll() {
    return this.resultRepo.find({
      order: { createdAt: "DESC" },
      relations: ["exam", "student", "student.user"],
    });
  }

  async getById(id: string) {
    const result = await this.resultRepo.findOne({
      where: { id },
      relations: ["exam", "student", "student.user"],
    });
    if (!result) throw new NotFoundException("Result not found");
    return result;
  }

  async getByStudent(studentId: string) {
    return this.resultRepo.find({
      where: { studentId },
      relations: ["exam"],
      order: { createdAt: "DESC" },
    });
  }

  async getStudentIdForUser(userId: string) {
    const student = await this.studentRepo.findOne({ where: { userId } });
    if (!student) throw new NotFoundException("Student profile not found");
    return student.id;
  }

  private computeGrade(percentage: number): string {
    if (percentage >= 90) return "A+";
    if (percentage >= 80) return "A";
    if (percentage >= 70) return "B";
    if (percentage >= 60) return "C";
    if (percentage >= 50) return "D";
    return "F";
  }

  async create(dto: CreateResultDto) {
    let percentage: number | null = null;
    let grade: string | null = null;
    const totalMarks = dto.totalMarks ?? null;
    const score = dto.score ?? null;

    if (score !== null && totalMarks && totalMarks > 0) {
      percentage = parseFloat(((score / totalMarks) * 100).toFixed(2));
      grade = this.computeGrade(percentage);
    } else if (score !== null && !totalMarks) {
      const exam = await this.examRepo.findOne({ where: { id: dto.examId } });
      if (exam?.totalMarks && exam.totalMarks > 0) {
        percentage = parseFloat(((score / exam.totalMarks) * 100).toFixed(2));
        grade = this.computeGrade(percentage);
      }
    }

    const result = this.resultRepo.create({
      examId: dto.examId,
      studentId: dto.studentId,
      score: score,
      totalMarks: totalMarks,
      percentage: percentage,
      grade: grade,
      status: (dto.status as any) ?? "pending",
      publishedAt: dto.publishedAt ?? null,
    });
    return this.resultRepo.save(result);
  }

  async update(id: string, dto: UpdateResultDto) {
    const result = await this.getById(id);
    const score = dto.score ?? result.score;
    const totalMarks = dto.totalMarks ?? result.totalMarks;
    let percentage = result.percentage;
    let grade = result.grade;

    if (score !== null && totalMarks && totalMarks > 0) {
      percentage = parseFloat(((score / totalMarks) * 100).toFixed(2));
      grade = this.computeGrade(percentage);
    }

    Object.assign(result, {
      score: dto.score !== undefined ? dto.score : result.score,
      totalMarks: dto.totalMarks !== undefined ? dto.totalMarks : result.totalMarks,
      percentage,
      grade,
      status: (dto.status as any) ?? result.status,
      publishedAt: dto.status === "published" ? (dto.publishedAt ?? new Date().toISOString().slice(0, 10)) : result.publishedAt,
    });
    return this.resultRepo.save(result);
  }

  async delete(id: string) {
    await this.getById(id);
    await this.resultRepo.delete(id);
    return { message: "Result deleted" };
  }

  async bulkCreate(examId: string, entries: Array<{ studentId: string; score?: number }>) {
    const exam = await this.examRepo.findOne({ where: { id: examId } });
    if (!exam) throw new NotFoundException("Exam not found");

    const results: Result[] = [];
    for (const entry of entries) {
      const existing = await this.resultRepo.findOne({ where: { examId, studentId: entry.studentId } });
      const score = entry.score ?? null;
      const totalMarks = exam.totalMarks ?? null;
      let percentage: number | null = null;
      let grade: string | null = null;
      if (score !== null && totalMarks && totalMarks > 0) {
        percentage = parseFloat(((score / totalMarks) * 100).toFixed(2));
        grade = this.computeGrade(percentage);
      }

      if (existing) {
        Object.assign(existing, { score, totalMarks, percentage, grade });
        results.push(await this.resultRepo.save(existing));
      } else {
        const result = this.resultRepo.create({ examId, studentId: entry.studentId, score, totalMarks, percentage, grade, status: "pending" });
        results.push(await this.resultRepo.save(result));
      }
    }
    return results;
  }

  async publishExamResults(examId: string) {
    const results = await this.resultRepo.find({ where: { examId } });
    const today = new Date().toISOString().slice(0, 10);
    for (const r of results) {
      r.status = "published";
      r.publishedAt = today;
      await this.resultRepo.save(r);
    }
    return { message: `Published ${results.length} results` };
  }
}
