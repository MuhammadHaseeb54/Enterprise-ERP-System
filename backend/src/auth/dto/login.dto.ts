import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString } from "class-validator";
import type { UserRole } from "../../common/types/user.types";

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsOptional()
  @IsIn(["admin", "teacher", "student"])
  role?: UserRole;
}
