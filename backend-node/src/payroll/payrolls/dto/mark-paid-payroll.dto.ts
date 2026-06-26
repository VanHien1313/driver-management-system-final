import { IsOptional, IsString } from 'class-validator';

export class MarkPaidPayrollDto {
  @IsOptional()
  @IsString()
  paid_at?: string;
}
