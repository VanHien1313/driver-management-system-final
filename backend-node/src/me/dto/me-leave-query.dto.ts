import { IsIn, IsOptional } from 'class-validator';
import { MePaginationDto } from './me-pagination.dto';

export class MeLeaveQueryDto extends MePaginationDto {
  @IsOptional()
  @IsIn(['pending', 'approved', 'rejected', 'cancelled'])
  status?: string;

  @IsOptional()
  @IsIn(['annual', 'sick', 'personal', 'maternity', 'unpaid'])
  leave_type?: string;
}
