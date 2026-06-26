import { IsDateString, IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateMyLeaveRequestDto {
  @IsOptional()
  @IsString()
  @IsIn(['annual', 'sick', 'personal', 'maternity', 'unpaid'])
  leave_type?: string | null;

  @IsOptional()
  @IsDateString()
  start_date?: string | null;

  @IsOptional()
  @IsDateString()
  end_date?: string | null;

  @IsOptional()
  @IsString()
  reason?: string | null;
}
