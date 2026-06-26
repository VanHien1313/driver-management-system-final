import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Max, Min } from 'class-validator';

const ASSIGNMENT_TYPES = ['shift', 'standby', 'training', 'admin', 'other'] as const;
const ASSIGNMENT_STATUSES = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;

function toOptionalNumber(value: unknown) {
  if (value === undefined || value === null || value === '') {
    return value;
  }
  return Number(value);
}

export class DriverAssignmentQueryDto {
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
  @IsString()
  @IsIn(ASSIGNMENT_STATUSES)
  status?: string;

  @IsOptional()
  @IsString()
  @IsIn(ASSIGNMENT_TYPES)
  assignment_type?: string;

  @IsOptional()
  @IsISO8601()
  date_from?: string;

  @IsOptional()
  @IsISO8601()
  date_to?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Transform(({ value }) => toOptionalNumber(value))
  @IsInt()
  @Min(0)
  skip?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalNumber(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
