import { IsDateString, IsIn, IsOptional } from 'class-validator';
import { MePaginationDto } from './me-pagination.dto';

export class MeScheduleQueryDto extends MePaginationDto {
  @IsOptional()
  @IsDateString()
  date_from?: string;

  @IsOptional()
  @IsDateString()
  date_to?: string;

  @IsOptional()
  @IsIn(['scheduled', 'in_progress', 'completed', 'cancelled'])
  status?: string;
}
