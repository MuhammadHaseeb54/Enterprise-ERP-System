import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Student } from "../students/entities/student.entity";
import { Fee } from "./entities/fee.entity";
import { CreateFeeDto } from "./dto/create-fee.dto";
import { UpdateFeeDto } from "./dto/update-fee.dto";

@Injectable()
export class FeesService {
  constructor(
    @InjectRepository(Fee) private readonly feeRepo: Repository<Fee>,
    @InjectRepository(Student) private readonly studentRepo: Repository<Student>,
  ) {}

  async getStudentIdForUser(userId: string) {
    const student = await this.studentRepo.findOne({ where: { userId } });
    if (!student) throw new NotFoundException("Student profile not found");
    return student.id;
  }

  async getAllFees() {
    return this.feeRepo.find({
      relations: ["student", "student.user"],
      order: { createdAt: "DESC" },
    });
  }

  async getFeeByStudent(studentId: string) {
    return this.feeRepo.find({
      where: { studentId },
      order: { monthYear: "DESC", createdAt: "DESC" },
    });
  }

  /** Upsert fee by studentId + monthYear (or create new if no monthYear provided) */
  async createOrUpdateFee(dto: CreateFeeDto) {
    // If monthYear given, upsert (one record per student per month)
    if (dto.monthYear) {
      const existing = await this.feeRepo.findOne({
        where: { studentId: dto.studentId, monthYear: dto.monthYear },
      });
      if (existing) {
        existing.amount = dto.amount ?? existing.amount;
        existing.dueDate = dto.dueDate ?? existing.dueDate;
        existing.voucherIssueDate = dto.voucherIssueDate ?? existing.voucherIssueDate;
        if (dto.paid !== undefined) {
          existing.paid = dto.paid;
          existing.status = dto.paid ? "paid" : "pending";
          if (dto.paid && !existing.paidDate) {
            existing.paidDate = new Date().toISOString().slice(0, 10);
          }
        }
        return this.feeRepo.save(existing);
      }
    }
    const fee = this.feeRepo.create({
      studentId: dto.studentId,
      amount: dto.amount,
      monthYear: dto.monthYear ?? null,
      dueDate: dto.dueDate ?? null,
      voucherIssueDate: dto.voucherIssueDate ?? null,
      paid: dto.paid ?? false,
      paidDate: dto.paid ? (dto.paidDate ?? new Date().toISOString().slice(0, 10)) : null,
      status: dto.paid ? "paid" : "pending",
    });
    return this.feeRepo.save(fee);
  }

  /** Legacy create used by old code */
  async createFee(dto: CreateFeeDto) {
    return this.createOrUpdateFee(dto);
  }

  async updateFee(id: string, dto: UpdateFeeDto) {
    const fee = await this.feeRepo.findOne({ where: { id } });
    if (!fee) throw new NotFoundException("Fee not found");
    if (dto.amount !== undefined) fee.amount = dto.amount;
    if (dto.monthYear !== undefined) fee.monthYear = dto.monthYear;
    if (dto.dueDate !== undefined) fee.dueDate = dto.dueDate;
    if (dto.voucherIssueDate !== undefined) fee.voucherIssueDate = dto.voucherIssueDate;
    if (dto.paid !== undefined) {
      fee.paid = dto.paid;
      fee.status = dto.paid ? "paid" : "pending";
    }
    if (dto.paidDate !== undefined) fee.paidDate = dto.paidDate;
    if (dto.status !== undefined) fee.status = dto.status;
    return this.feeRepo.save(fee);
  }

  /** Mark a single fee as paid today */
  async markPaid(id: string) {
    const fee = await this.feeRepo.findOne({ where: { id } });
    if (!fee) throw new NotFoundException("Fee not found");
    fee.paid = true;
    fee.status = "paid";
    fee.paidDate = new Date().toISOString().slice(0, 10);
    return this.feeRepo.save(fee);
  }

  /** Mark oldest unpaid fee for a student as paid */
  async markOldestUnpaid(studentId: string) {
    const fees = await this.feeRepo.find({
      where: { studentId, paid: false },
      order: { monthYear: "ASC", createdAt: "ASC" },
    });
    if (!fees.length) throw new NotFoundException("No unpaid fees found");
    const fee = fees[0];
    fee.paid = true;
    fee.status = "paid";
    fee.paidDate = new Date().toISOString().slice(0, 10);
    return this.feeRepo.save(fee);
  }

  async deleteFee(id: string) {
    const fee = await this.feeRepo.findOne({ where: { id } });
    if (!fee) throw new NotFoundException("Fee not found");
    await this.feeRepo.delete(id);
    return { message: "Fee deleted" };
  }

  /** Legacy status update */
  async updateFeeStatus(id: string, dto: UpdateFeeDto) {
    return this.updateFee(id, dto);
  }

  async getTotalOutstanding(studentId: string) {
    const fees = await this.getFeeByStudent(studentId);
    const total = fees.filter(f => !f.paid && f.status !== "paid").reduce((s, f) => s + Number(f.amount || 0), 0);
    return { total };
  }

  /** Returns all students (active) with their fee records for the overview table */
  async getStudentFeeOverview() {
    const students = await this.studentRepo.find({
      where: { enrollmentStatus: "Active" },
      relations: ["user"],
      order: { fullName: "ASC" },
    });
    const fees = await this.feeRepo.find({ order: { monthYear: "DESC" } });
    return students.map(s => {
      const sf = fees.filter(f => f.studentId === s.id);
      const unpaid = sf.filter(f => !f.paid && f.status !== "paid");
      const paid = sf.filter(f => f.paid || f.status === "paid");
      return {
        student: s,
        fees: sf,
        paidCount: paid.length,
        unpaidCount: unpaid.length,
        totalCount: sf.length,
        unpaidMonths: unpaid.map(f => f.monthYear || f.dueDate || "").filter(Boolean),
      };
    });
  }
}
