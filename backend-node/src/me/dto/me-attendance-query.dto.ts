import { IsDateString, IsIn, IsOptional } from 'class-validator';
import { MePaginationDto } from './me-pagination.dto';

export class MeAttendanceQueryDto extends MePaginationDto {
  @IsOptional()
  @IsDateString()
  from_date?: string;

  @IsOptional()
  @IsDateString()
  to_date?: string;

  @IsOptional()
  @IsIn(['present', 'absent', 'leave', 'holiday', 'half_day'])
  status?: string;
}
