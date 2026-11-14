import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Teacher } from "../teachers/entities/teacher.entity";
import { Salary } from "./entities/salary.entity";

@Injectable()
export class SalariesService {
  constructor(
    @InjectRepository(Salary) private readonly salaryRepo: Repository<Salary>,
    @InjectRepository(Teacher) private readonly teacherRepo: Repository<Teacher>,
  ) {}

  async getTeacherIdForUser(userId: string) {
    const teacher = await this.teacherRepo.findOne({ where: { userId } });
    if (!teacher) {
      throw new NotFoundException("Teacher profile not found");
    }
    return teacher.id;
  }

  async createSalary(dto: { teacherId: string; amount: number; dueDate: string }) {
    const salary = this.salaryRepo.create({
      ...dto,
      status: "pending",
      paidDate: null,
    });
    return this.salaryRepo.save(salary);
  }

  async getAllSalaries() {
    return this.salaryRepo.find({ order: { createdAt: "DESC" }, relations: ["teacher", "teacher.user"] });
  }

  async getSalaryByTeacher(teacherId: string) {
    return this.salaryRepo.find({
      where: { teacherId },
      order: { createdAt: "DESC" },
    });
  }

  async updateSalaryStatus(id: string, dto: { status: "pending" | "paid" | "overdue"; paidDate?: string }) {
    const salary = await this.salaryRepo.findOne({ where: { id } });
    if (!salary) {
      throw new NotFoundException("Salary not found");
    }

    salary.status = dto.status;
    salary.paidDate = dto.paidDate ?? salary.paidDate;
    return this.salaryRepo.save(salary);
  }

  async deleteSalary(id: string) {
    const salary = await this.salaryRepo.findOne({ where: { id } });
    if (!salary) {
      throw new NotFoundException("Salary not found");
    }

    await this.salaryRepo.delete(id);
    return { message: "Salary deleted" };
  }
}
