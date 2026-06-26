import { IsIn, IsOptional } from 'class-validator';
import { MePaginationDto } from './me-pagination.dto';

export class MeViolationQueryDto extends MePaginationDto {
  @IsOptional()
  @IsIn(['open', 'resolved', 'appealed', 'dismissed'])
  status?: string;

  @IsOptional()
  @IsIn(['light', 'medium', 'severe'])
  level?: string;
}
