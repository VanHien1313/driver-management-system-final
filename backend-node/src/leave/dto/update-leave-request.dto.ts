import { Transform } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateLeaveRequestDto {
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? value : Number(value)))
  @IsInt()
  @Min(1)
  driver_id?: number | null;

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

  @IsOptional()
  @IsString()
  @IsIn(['pending', 'cancelled'])
  status?: string | null;
}
