import { IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateDriverHealthRecordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  health_cert_code: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  hospital_name: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  doctor_name?: string | null;

  @IsDateString()
  issue_date: string;

  @IsDateString()
  expiry_date: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  result?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}
