import { IsBoolean, IsDateString, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class UpdateFeeDto {
  @IsNumber()
  @Min(0)
  @IsOptional()
  amount?: number;

  @IsString()
  @IsOptional()
  monthYear?: string;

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

  @IsString()
  @IsOptional()
  status?: string;
}
