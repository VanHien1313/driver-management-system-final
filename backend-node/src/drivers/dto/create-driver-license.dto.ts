import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateDriverLicenseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  license_number: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  license_class: string;

  @IsDateString()
  issue_date: string;

  @IsDateString()
  expiry_date: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  issuing_authority?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  status?: string;
}
