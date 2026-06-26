import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AppealMyViolationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  reason: string;
}
