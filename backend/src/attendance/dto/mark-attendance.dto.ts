import { IsDateString, IsIn, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class MarkAttendanceDto {
  @IsOptional()
  @IsString()
  studentId?: string;

  @IsOptional()
  @IsString()
  teacherId?: string;

  @IsDateString()
  date: string;

  @IsIn(["present", "absent", "leave", "late"])
  status: "present" | "absent" | "leave" | "late";

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}
