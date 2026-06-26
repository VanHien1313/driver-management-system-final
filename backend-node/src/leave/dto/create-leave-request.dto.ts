import { Transform } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateLeaveRequestDto {
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? value : Number(value)))
  @IsInt()
  @Min(1)
  driver_id: number;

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

  @IsOptional()
  @IsString()
  @IsIn(['pending', 'cancelled'])
  status?: string | null;
}
