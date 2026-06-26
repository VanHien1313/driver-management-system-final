export class WorkShiftResponseDto {
  id: number;
  shift_code: string;
  shift_name: string;
  default_start_time: string;
  default_end_time: string;
  description: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date | null;
}
