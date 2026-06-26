import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

function toOptionalBoolean(value: unknown) {
  if (value === undefined || value === null || value === '') {
    return value;
  }
  if (value === true || value === 'true' || value === '1' || value === 1) {
    return true;
  }
  if (value === false || value === 'false' || value === '0' || value === 0) {
    return false;
  }
  return value;
}

export class UpdateViolationDto {
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? value : Number(value)))
  @IsInt()
  @Min(1)
  driver_id?: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  violation_code?: string | null;

  @IsOptional()
  @IsDateString()
  violation_date?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  content?: string;

  @IsOptional()
  @IsString()
  @IsIn(['light', 'medium', 'severe'])
  level?: string;

  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? value : Number(value)))
  @IsNumber()
  @Min(0)
  penalty_amount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  action?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(['open', 'resolved', 'appealed', 'dismissed'])
  status?: string;

  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  is_appealed?: boolean;
}
