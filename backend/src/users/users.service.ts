import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "./entities/user.entity";
import { UpdateProfileDto } from "./dto/update-profile.dto";

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly userRepo: Repository<User>) {}

  async getUserById(id: string) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.getUserById(userId);

    if (dto.email && dto.email.trim().toLowerCase() !== user.email.toLowerCase()) {
      throw new ForbiddenException("Changing login email is disabled.");
    }

    if (dto.name) {
      user.name = dto.name.trim();
    }

    return this.userRepo.save(user);
  }

  async changePassword(_userId: string, _oldPassword: string, _newPassword: string) {
    throw new ForbiddenException("Changing password is disabled.");
  }
}
