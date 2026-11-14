import { IsArray, IsDateString, IsEmail, IsNumber, IsOptional, IsString, Matches, Min, MinLength } from "class-validator";

export class UpdateStudentDto {
  @IsString()
  @IsOptional()
  fullName?: string;

  @IsEmail()
  @IsOptional()
  academyEmail?: string;

  @IsString()
  @IsOptional()
  personalEmail?: string;

  @IsString()
  @IsOptional()
  @MinLength(6)
  password?: string;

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

  @IsDateString()
  @IsOptional()
  enrollmentDate?: string;

  @IsDateString()
  @IsOptional()
  admissionDate?: string;

  @IsString()
  @IsOptional()
  enrollmentStatus?: string;

  @IsString()
  @IsOptional()
  dateOfBirth?: string;

  @IsString()
  @IsOptional()
  gender?: string;

  @IsString()
  @IsOptional()
  nationalId?: string;

  @IsString()
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  guardianName?: string;

  @IsString()
  @IsOptional()
  guardianPhone?: string;

  @IsString()
  @IsOptional()
  address?: string;



  @IsString()
  @IsOptional()
  scholarship?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  siblings?: string[];

  @IsString()
  @IsOptional()
  image?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  monthlyFee?: number;

  @IsDateString()
  @IsOptional()
  graduationDate?: string;

  @IsDateString()
  @IsOptional()
  droppedDate?: string;
}
