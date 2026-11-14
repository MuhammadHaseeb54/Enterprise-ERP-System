import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as bcrypt from "bcryptjs";
import { User } from "../users/entities/user.entity";
import { Student } from "./entities/student.entity";
import { CreateStudentDto } from "./dto/create-student.dto";
import { UpdateStudentDto } from "./dto/update-student.dto";

@Injectable()
export class StudentsService {
  constructor(
    @InjectRepository(Student) private readonly studentRepo: Repository<Student>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  async getAllStudents() {
    return this.studentRepo.find({ relations: ["user"], order: { createdAt: "DESC" } });
  }

  async searchStudents(query: string, page = 1, limit = 10) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
    const q = `%${query.trim()}%`;

    const [items, total] = await this.studentRepo
      .createQueryBuilder("student")
      .leftJoinAndSelect("student.user", "user")
      .where("student.fullName ILIKE :q", { q })
      .orWhere("user.email ILIKE :q", { q })
      .orderBy("student.createdAt", "DESC")
      .skip((safePage - 1) * safeLimit)
      .take(safeLimit)
      .getManyAndCount();

    return { items, total, page: safePage, limit: safeLimit };
  }

  async getStudentById(id: string) {
    const student = await this.studentRepo.findOne({ where: { id }, relations: ["user"] });
    if (!student) {
      throw new NotFoundException("Student not found");
    }
    return student;
  }

  async getStudentByUserId(userId: string) {
    const student = await this.studentRepo.findOne({
      where: { userId },
      relations: ["user"],
    });
    if (!student) {
      throw new NotFoundException("Student not found");
    }
    return student;
  }

  async updateStudentSelf(userId: string, dto: { phone?: string; address?: string; personalEmail?: string; image?: string }) {
    const student = await this.studentRepo.findOne({ where: { userId }, relations: ["user"] });
    if (!student) throw new NotFoundException("Student not found");
    if (dto.phone !== undefined) student.phone = dto.phone || null;
    if (dto.address !== undefined) student.address = dto.address || null;
    if (dto.personalEmail !== undefined) student.personalEmail = dto.personalEmail || null;
    if (dto.image !== undefined) student.image = dto.image || null;
    return this.studentRepo.save(student);
  }

  async createStudent(dto: CreateStudentDto) {
    const existing = await this.userRepo.findOne({ where: { email: dto.academyEmail } });
    if (existing) {
      throw new BadRequestException("Email already registered");
    }

    const user = this.userRepo.create({
      email: dto.academyEmail,
      name: dto.fullName,
      role: "student",
      password: await bcrypt.hash(dto.password || "admin", 10),
      isEmailVerified: true,
    });

    const savedUser = await this.userRepo.save(user);

    const student = this.studentRepo.create({
      userId: savedUser.id,
      fullName: dto.fullName,
      rollNumber: dto.rollNumber,
      batch: dto.batch,
      classroom: dto.classroom || null,
      enrollmentDate: dto.enrollmentDate || null,
      admissionDate: dto.admissionDate || null,
      enrollmentStatus: (dto.enrollmentStatus as any) || "Active",
      dateOfBirth: dto.dateOfBirth || null,
      gender: dto.gender || null,
      nationalId: dto.nationalId || null,
      personalEmail: dto.personalEmail || null,
      phone: dto.phone || null,
      guardianName: dto.guardianName || null,
      guardianPhone: dto.guardianPhone || null,
      address: dto.address || null,
      scholarship: dto.scholarship || null,
      siblings: dto.siblings || null,
      image: dto.image || null,
      monthlyFee: dto.monthlyFee ?? 0,
      graduationDate: dto.graduationDate || null,
      droppedDate: dto.droppedDate || null,
    });

    return this.studentRepo.save(student);
  }

  async updateStudent(id: string, dto: UpdateStudentDto) {
    const student = await this.getStudentById(id);

    const user = await this.userRepo.findOne({ where: { id: student.userId } });
    if (user) {
      if (dto.fullName) {
        user.name = dto.fullName;
      }
      if (dto.academyEmail && dto.academyEmail !== user.email) {
        const existing = await this.userRepo.findOne({ where: { email: dto.academyEmail } });
        if (existing && existing.id !== user.id) {
          throw new BadRequestException("Email already registered");
        }
        user.email = dto.academyEmail;
      }
      if (dto.password) {
        user.password = await bcrypt.hash(dto.password, 10);
      }
      await this.userRepo.save(user);
    }

    Object.assign(student, {
      fullName: dto.fullName ?? student.fullName,
      rollNumber: dto.rollNumber ?? student.rollNumber,
      batch: dto.batch ?? student.batch,
      classroom: dto.classroom ?? student.classroom,
      enrollmentDate: dto.enrollmentDate ?? student.enrollmentDate,
      admissionDate: dto.admissionDate ?? student.admissionDate,
      enrollmentStatus: (dto.enrollmentStatus as any) ?? student.enrollmentStatus,
      dateOfBirth: dto.dateOfBirth ?? student.dateOfBirth,
      gender: dto.gender ?? student.gender,
      nationalId: dto.nationalId ?? student.nationalId,
      personalEmail: dto.personalEmail ?? student.personalEmail,
      phone: dto.phone ?? student.phone,
      guardianName: dto.guardianName ?? student.guardianName,
      guardianPhone: dto.guardianPhone ?? student.guardianPhone,
      address: dto.address ?? student.address,
      scholarship: dto.scholarship ?? student.scholarship,
      siblings: dto.siblings ?? student.siblings,
      image: dto.image ?? student.image,
      monthlyFee: dto.monthlyFee ?? student.monthlyFee,
      graduationDate: dto.graduationDate ?? student.graduationDate,
      droppedDate: dto.droppedDate ?? student.droppedDate,
    });
    return this.studentRepo.save(student);
  }

  async deleteStudent(id: string) {
    const student = await this.getStudentById(id);
    await this.studentRepo.delete(id);
    await this.userRepo.delete(student.userId);
    return { message: "Student deleted" };
  }
}
