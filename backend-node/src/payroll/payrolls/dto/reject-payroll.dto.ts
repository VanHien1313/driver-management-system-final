import { IsOptional, IsString, MaxLength } from 'class-validator';

export class RejectPayrollDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
