import {
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class CreateDriverDto {
  @IsString()
  @IsNotEmpty()
  driver_code: string;

  @IsString()
  @IsNotEmpty()
  full_name: string;

  @IsDateString()
  date_of_birth: string;

  @IsString()
  @IsNotEmpty()
  citizen_id: string;

  @IsString()
  @Matches(/^\d{10,11}$/)
  phone: string;

  @IsDateString()
  hire_date: string;

  @IsOptional()
  @IsString()
  @IsIn(['male', 'female', 'other'])
  gender?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  emergency_contact?: string;

  @IsOptional()
  @IsString()
  emergency_phone?: string;

  @IsOptional()
  user_id?: number;

  @IsOptional()
  @IsDateString()
  termination_date?: string;

  @IsOptional()
  @IsString()
  @IsIn(['active', 'probation', 'suspended', 'terminated'])
  status?: string;
}
