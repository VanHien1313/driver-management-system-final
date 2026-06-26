import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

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

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

export class CreateWorkShiftDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  shift_code: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  shift_name: string;

  @IsString()
  @Matches(TIME_PATTERN, { message: 'default_start_time must use HH:mm or HH:mm:ss format' })
  default_start_time: string;

  @IsString()
  @Matches(TIME_PATTERN, { message: 'default_end_time must use HH:mm or HH:mm:ss format' })
  default_end_time: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @IsOptional()
  @Transform(({ value }) => toOptionalBoolean(value))
  @IsBoolean()
  is_active?: boolean;
}
