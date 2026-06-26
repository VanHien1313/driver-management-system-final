import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateDriverHealthRecordDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  health_cert_code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  hospital_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  doctor_name?: string | null;

  @IsOptional()
  @IsDateString()
  issue_date?: string;

  @IsOptional()
  @IsDateString()
  expiry_date?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  result?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}
