import { IsIn, IsOptional, IsString } from "class-validator";

export class UpdateAttendanceDto {
  @IsOptional()
  @IsIn(["present", "absent", "leave", "late"])
  status?: "present" | "absent" | "leave" | "late";

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}
