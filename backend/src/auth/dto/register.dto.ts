import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MinLength } from "class-validator";
import type { UserRole } from "../../common/types/user.types";

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsIn(["teacher", "student"])
  role: UserRole;

  @IsString()
  @IsOptional()
  phone?: string;

  // Student-specific optional fields during registration
  @IsString()
  @IsOptional()
  @Matches(/^[A-Za-z0-9-]+$/, { message: "rollNumber must be alphanumeric" })
  rollNumber?: string;

  @IsString()
  @IsOptional()
  batch?: string;

  @IsString()
  @IsOptional()
  classroom?: string;

  // Teacher-specific optional fields during registration
  @IsString()
  @IsOptional()
  subjects?: string;
}
