import { IsIn, IsOptional } from 'class-validator';
import { MePaginationDto } from './me-pagination.dto';

export class MeProfileUpdateQueryDto extends MePaginationDto {
  @IsOptional()
  @IsIn(['pending', 'approved', 'rejected', 'cancelled'])
  status?: string;
}
