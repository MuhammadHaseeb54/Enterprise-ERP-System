import { IsEmail, IsIn, IsNotEmpty, IsString, MinLength } from "class-validator";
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

  @IsIn(["admin", "teacher", "student"])
  role: UserRole;
}
