import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { ReportPaginationDto } from './report-pagination.dto';

export class ViolationReportQueryDto extends ReportPaginationDto {
  @IsOptional()
  @IsDateString()
  from_date?: string;

  @IsOptional()
  @IsDateString()
  to_date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  driver_id?: number;

  @IsOptional()
  @IsIn(['open', 'resolved', 'appealed', 'dismissed'])
  status?: string;

  @IsOptional()
  @IsIn(['light', 'medium', 'severe'])
  level?: string;
}
