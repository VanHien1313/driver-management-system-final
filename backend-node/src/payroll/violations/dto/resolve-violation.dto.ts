import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class ResolveViolationDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  action?: string;

  @IsOptional()
  @IsDateString()
  resolved_at?: string;
}
