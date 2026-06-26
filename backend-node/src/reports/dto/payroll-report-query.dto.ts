import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ReportPaginationDto } from './report-pagination.dto';

export class PayrollReportQueryDto extends ReportPaginationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2020)
  year?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  period_id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  driver_id?: number;

  @IsOptional()
  @IsIn(['draft', 'pending', 'approved', 'rejected', 'paid'])
  status?: string;
}
