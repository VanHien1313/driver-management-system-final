import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { MePaginationDto } from './me-pagination.dto';

export class MeTrainingResultQueryDto extends MePaginationDto {
  @IsOptional()
  @IsIn(['pending', 'pass', 'fail'])
  result?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  course_id?: number;
}
