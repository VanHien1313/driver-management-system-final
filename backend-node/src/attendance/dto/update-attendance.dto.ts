import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

export class UpdateAttendanceDto {
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? value : Number(value)))
  @IsInt()
  @Min(1)
  driver_id?: number;

  @IsOptional()
  @IsDateString()
  work_date?: string;

  @IsOptional()
  @IsString()
  @IsIn(['present', 'absent', 'leave', 'holiday', 'half_day'])
  status?: string;

  @IsOptional()
  @Matches(TIME_PATTERN)
  check_in?: string | null;

  @IsOptional()
  @Matches(TIME_PATTERN)
  check_out?: string | null;

  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? value : Number(value)))
  @IsNumber()
  @Min(0)
  @Max(24)
  total_hours?: number;

  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? value : Number(value)))
  @IsNumber()
  @Min(0)
  @Max(12)
  overtime_hours?: number;

  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? value : Number(value)))
  @IsInt()
  @Min(0)
  trip_count?: number;

  @IsOptional()
  @IsString()
  @IsIn(['manual', 'gps', 'app', 'card'])
  check_in_source?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;

  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? value : Number(value)))
  @IsInt()
  @Min(1)
  approved_by?: number | null;
}
