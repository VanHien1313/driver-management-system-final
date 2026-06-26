import { IsInt, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

export class LinkDriverUserDto {
  @IsOptional()
  @Transform(({ value }) => (value === null || value === '' ? null : Number(value)))
  @IsInt()
  user_id?: number | null;
}
