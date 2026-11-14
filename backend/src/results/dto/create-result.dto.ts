import { IsDateString, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class CreateResultDto {
  @IsNotEmpty()
  @IsString()
  examId: string;

  @IsNotEmpty()
  @IsString()
  studentId: string;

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
