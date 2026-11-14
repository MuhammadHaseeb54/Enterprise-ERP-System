import { IsDateString, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, IsArray } from "class-validator";

export class CreateExamDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @IsDateString()
  scheduledDate: string;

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
  @IsArray()
  assignedStudentIds?: string[];

  @IsOptional()
  @IsString()
  teacherId?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
