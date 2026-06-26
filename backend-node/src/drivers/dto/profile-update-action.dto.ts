import { IsOptional, IsString } from 'class-validator';

export class RejectProfileUpdateRequestDto {
  @IsString()
  reason: string;
}

export class ApproveProfileUpdateRequestDto {
  @IsOptional()
  @IsString()
  response_note?: string;
}
