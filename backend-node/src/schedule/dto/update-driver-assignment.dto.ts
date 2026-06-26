import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, MaxLength, Min } from 'class-validator';

const ASSIGNMENT_TYPES = ['shift', 'standby', 'training', 'admin', 'other'] as const;

function toOptionalNumber(value: unknown) {
  if (value === undefined || value === null || value === '') {
    return value;
  }
  return Number(value);
}

export class UpdateDriverAssignmentDto {
  @IsOptional()
  @Transform(({ value }) => toOptionalNumber(value))
  @IsInt()
  @Min(1)
  driver_id?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalNumber(value))
  @IsInt()
  @Min(1)
  shift_id?: number;

  @IsOptional()
  @IsISO8601()
  start_datetime?: string;

  @IsOptional()
  @IsISO8601()
  end_datetime?: string;

  @IsOptional()
  @IsString()
  @IsIn(ASSIGNMENT_TYPES)
  assignment_type?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  task_description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}
