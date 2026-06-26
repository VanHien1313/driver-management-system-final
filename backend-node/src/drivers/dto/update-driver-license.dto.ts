import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateDriverLicenseDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  license_number?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  license_class?: string;

  @IsOptional()
  @IsDateString()
  issue_date?: string;

  @IsOptional()
  @IsDateString()
  expiry_date?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  issuing_authority?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  status?: string;
}
