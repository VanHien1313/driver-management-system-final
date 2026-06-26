import { IsDateString, IsIn, IsOptional, IsString } from 'class-validator';

export class CreateMyLeaveRequestDto {
  @IsString()
  @IsIn(['annual', 'sick', 'personal', 'maternity', 'unpaid'])
  leave_type: string;

  @IsDateString()
  start_date: string;

  @IsDateString()
  end_date: string;

  @IsOptional()
  @IsString()
  reason?: string | null;
}
