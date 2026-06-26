import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

const ASSIGNMENT_TYPES = ['shift', 'standby', 'training', 'admin', 'other'] as const;

function toOptionalNumber(value: unknown) {
  if (value === undefined || value === null || value === '') {
    return value;
  }
  return Number(value);
}

export class CreateDriverAssignmentDto {
  @Transform(({ value }) => toOptionalNumber(value))
  @IsInt()
  @Min(1)
  driver_id: number;

  @Transform(({ value }) => toOptionalNumber(value))
  @IsInt()
  @Min(1)
  shift_id: number;

  @IsISO8601()
  start_datetime: string;

  @IsISO8601()
  end_datetime: string;

  @IsString()
  @IsNotEmpty()
  @IsIn(ASSIGNMENT_TYPES)
  assignment_type: string;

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
