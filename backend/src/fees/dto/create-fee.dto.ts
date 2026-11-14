import { IsBoolean, IsDateString, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateFeeDto {
  @IsString()
  studentId: string;

  @IsNumber()
  @Min(0)
  amount: number;

  @IsString()
  @IsOptional()
  monthYear?: string; // "YYYY-MM"

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsDateString()
  @IsOptional()
  voucherIssueDate?: string;

  @IsBoolean()
  @IsOptional()
  paid?: boolean;

  @IsDateString()
  @IsOptional()
  paidDate?: string;
}
