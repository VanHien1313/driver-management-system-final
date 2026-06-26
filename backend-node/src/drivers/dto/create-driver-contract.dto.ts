import { Transform } from 'class-transformer';
import { IsDateString, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateDriverContractDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  contract_code: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  contract_type?: string;

  @IsDateString()
  start_date: string;

  @IsOptional()
  @IsDateString()
  end_date?: string | null;

  @IsOptional()
  @IsDateString()
  probation_end_date?: string | null;

  @Transform(({ value }) => (value === '' || value === null || value === undefined ? value : Number(value)))
  @IsNumber()
  base_salary: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  position?: string | null;

  @IsOptional()
  @IsDateString()
  signed_at?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  status?: string;
}
