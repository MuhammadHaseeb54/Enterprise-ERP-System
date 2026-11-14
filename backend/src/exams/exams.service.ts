import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Exam } from "./entities/exam.entity";
import { CreateExamDto } from "./dto/create-exam.dto";
import { UpdateExamDto } from "./dto/update-exam.dto";
import { Student } from "../students/entities/student.entity";

@Injectable()
export class ExamsService {
  constructor(
    @InjectRepository(Exam) private readonly examRepo: Repository<Exam>,
    @InjectRepository(Student) private readonly studentRepo: Repository<Student>,
  ) {}

  getAll() {
    return this.examRepo.find({ order: { scheduledDate: "DESC" }, relations: ["teacher"] });
  }

  async getById(id: string) {
    const exam = await this.examRepo.findOne({ where: { id }, relations: ["teacher"] });
    if (!exam) throw new NotFoundException("Exam not found");
    return exam;
  }

  async create(dto: CreateExamDto) {
    const exam = this.examRepo.create({
      title: dto.title,
      scheduledDate: dto.scheduledDate,
      status: (dto.status as any) ?? "scheduled",
      subject: dto.subject ?? null,
      type: dto.type ?? null,
      totalMarks: dto.totalMarks ?? null,
      assignedBatch: dto.assignedBatch ?? null,
      assignedClassroom: dto.assignedClassroom ?? null,
      assignedStudentIds: dto.assignedStudentIds ?? null,
      teacherId: dto.teacherId ?? null,
      description: dto.description ?? null,
    });
    return this.examRepo.save(exam);
  }

  async update(id: string, dto: UpdateExamDto) {
    const exam = await this.getById(id);
    Object.assign(exam, {
      title: dto.title ?? exam.title,
      scheduledDate: dto.scheduledDate ?? exam.scheduledDate,
      status: (dto.status as any) ?? exam.status,
      subject: dto.subject ?? exam.subject,
      type: dto.type ?? exam.type,
      totalMarks: dto.totalMarks ?? exam.totalMarks,
      assignedBatch: dto.assignedBatch ?? exam.assignedBatch,
      assignedClassroom: dto.assignedClassroom ?? exam.assignedClassroom,
      assignedStudentIds: dto.assignedStudentIds ?? exam.assignedStudentIds,
      teacherId: dto.teacherId ?? exam.teacherId,
      description: dto.description ?? exam.description,
    });
    return this.examRepo.save(exam);
  }

  async delete(id: string) {
    await this.getById(id);
    await this.examRepo.delete(id);
    return { message: "Exam deleted" };
  }

  async getAssignedStudents(examId: string) {
    const exam = await this.getById(examId);
    const conditions: any[] = [];
    let students: Student[] = [];

    const allStudents = await this.studentRepo.find({ relations: ["user"] });

    if (exam.assignedStudentIds?.length) {
      students = allStudents.filter((s) => exam.assignedStudentIds!.includes(s.id));
    }
    if (exam.assignedBatch) {
      const batchStudents = allStudents.filter((s) => s.batch === exam.assignedBatch);
      students = [...new Map([...students, ...batchStudents].map((s) => [s.id, s])).values()];
    }
    if (exam.assignedClassroom) {
      const classStudents = allStudents.filter((s) => s.classroom === exam.assignedClassroom);
      students = [...new Map([...students, ...classStudents].map((s) => [s.id, s])).values()];
    }

    return students;
  }
}
