import { IsDateString, IsIn, IsNumber, IsOptional, IsString } from "class-validator";

export class UpdateExamDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsDateString()
  scheduledDate?: string;

  @IsOptional()
  @IsIn(["scheduled", "completed", "cancelled"])
  status?: string;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsNumber()
  totalMarks?: number;

  @IsOptional()
  @IsString()
  assignedBatch?: string;

  @IsOptional()
  @IsString()
  assignedClassroom?: string;

  @IsOptional()
  assignedStudentIds?: string[];

  @IsOptional()
  @IsString()
  teacherId?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
