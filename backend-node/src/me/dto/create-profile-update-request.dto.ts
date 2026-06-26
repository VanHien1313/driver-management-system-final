import { IsEmail, IsOptional, IsString } from 'class-validator';

export class CreateProfileUpdateRequestDto {
  @IsOptional()
  @IsString()
  phone?: string;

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
}
