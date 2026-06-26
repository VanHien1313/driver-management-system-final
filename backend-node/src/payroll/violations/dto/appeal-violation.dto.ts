import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AppealViolationDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  action?: string;
}
