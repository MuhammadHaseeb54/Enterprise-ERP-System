import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as bcrypt from "bcryptjs";
import { User } from "../users/entities/user.entity";
import { Teacher } from "./entities/teacher.entity";
import { CreateTeacherDto } from "./dto/create-teacher.dto";
import { UpdateTeacherDto } from "./dto/update-teacher.dto";

@Injectable()
export class TeachersService {
  constructor(
    @InjectRepository(Teacher) private readonly teacherRepo: Repository<Teacher>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  async getAllTeachers() {
    return this.teacherRepo.find({ relations: ["user"], order: { createdAt: "DESC" } });
  }

  async getTeacherById(id: string) {
    const teacher = await this.teacherRepo.findOne({ where: { id }, relations: ["user"] });
    if (!teacher) {
      throw new NotFoundException("Teacher not found");
    }

    return teacher;
  }

  async getTeacherByUserId(userId: string) {
    const teacher = await this.teacherRepo.findOne({
      where: { userId },
      relations: ["user"],
    });
    if (!teacher) {
      throw new NotFoundException("Teacher not found");
    }
    return teacher;
  }

  async updateTeacherByUserId(userId: string, dto: UpdateTeacherDto) {
    const teacher = await this.teacherRepo.findOne({ where: { userId }, relations: ["user"] });
    if (!teacher) throw new NotFoundException("Teacher not found");
    // Only allow safe fields for self-update
    const allowed: (keyof UpdateTeacherDto)[] = ["phone", "address", "personalEmail", "image"];
    for (const key of allowed) {
      if (dto[key] !== undefined) {
        (teacher as any)[key] = dto[key];
      }
    }
    return this.teacherRepo.save(teacher);
  }

  async createTeacher(dto: CreateTeacherDto) {
    const existing = await this.userRepo.findOne({ where: { email: dto.academyEmail } });
    if (existing) {
      throw new BadRequestException("Email already registered");
    }

    const user = this.userRepo.create({
      email: dto.academyEmail,
      name: dto.name,
      role: "teacher",
      password: await bcrypt.hash(dto.password || "admin", 10),
      isEmailVerified: true,
    });

    const savedUser = await this.userRepo.save(user);

    const teacher = this.teacherRepo.create({
      userId: savedUser.id,
      personalEmail: dto.personalEmail || null,
      phone: dto.phone || null,
      dob: dto.dob || null,
      nationalId: dto.nationalId || null,
      address: dto.address || null,
      subjects: dto.subjects || null,
      image: dto.image || null,
      joiningDate: dto.joiningDate || null,
      contractEndDate: dto.contractEndDate || null,
      monthlySalary: dto.monthlySalary ?? 0,
      status: (dto.status as any) || "Joined",
      assignedClassrooms: dto.assignedClassrooms?.length ? dto.assignedClassrooms : null,
      assignedBatches: dto.assignedBatches?.length ? dto.assignedBatches : null,
    });

    return this.teacherRepo.save(teacher);
  }

  async updateTeacher(id: string, dto: UpdateTeacherDto) {
    const teacher = await this.getTeacherById(id);
    const user = await this.userRepo.findOne({ where: { id: teacher.userId } });
    if (user) {
      if (dto.name) {
        user.name = dto.name;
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

    Object.assign(teacher, {
      personalEmail: dto.personalEmail ?? teacher.personalEmail,
      phone: dto.phone ?? teacher.phone,
      dob: dto.dob ?? teacher.dob,
      nationalId: dto.nationalId ?? teacher.nationalId,
      address: dto.address ?? teacher.address,
      subjects: dto.subjects ?? teacher.subjects,
      image: dto.image ?? teacher.image,
      joiningDate: dto.joiningDate ?? teacher.joiningDate,
      contractEndDate: dto.contractEndDate ?? teacher.contractEndDate,
      monthlySalary: dto.monthlySalary ?? teacher.monthlySalary,
      status: (dto.status as any) ?? teacher.status,
      assignedClassrooms: dto.assignedClassrooms ?? teacher.assignedClassrooms,
      assignedBatches: dto.assignedBatches ?? teacher.assignedBatches,
    });
    return this.teacherRepo.save(teacher);
  }

  async deleteTeacher(id: string) {
    const teacher = await this.getTeacherById(id);
    await this.teacherRepo.delete(id);
    await this.userRepo.delete(teacher.userId);
    return { message: "Teacher deleted" };
  }
}
