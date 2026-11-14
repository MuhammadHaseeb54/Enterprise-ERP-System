import { IsDateString, IsIn, IsNumber, IsOptional, IsString } from "class-validator";

export class UpdateResultDto {
  @IsOptional()
  @IsString()
  examId?: string;

  @IsOptional()
  @IsString()
  studentId?: string;

  @IsOptional()
  @IsNumber()
  score?: number;

  @IsOptional()
  @IsNumber()
  totalMarks?: number;

  @IsOptional()
  @IsIn(["pending", "published"])
  status?: string;

  @IsOptional()
  @IsDateString()
  publishedAt?: string;
}
