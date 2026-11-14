import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MinLength,
  Min,
  IsArray,
} from "class-validator";

export class CreateStudentDto {
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @IsEmail()
  academyEmail: string;

  @IsString()
  @IsOptional()
  personalEmail?: string;

  @IsString()
  @IsOptional()
  @MinLength(6)
  password?: string;

  @IsString()
  @Matches(/^[A-Za-z0-9-]+$/, { message: "rollNumber must be alphanumeric" })
  rollNumber: string;

  @IsString()
  @IsNotEmpty()
  batch: string;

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
