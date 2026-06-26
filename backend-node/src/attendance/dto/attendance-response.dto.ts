export class AttendanceResponseDto {
  id: string;
  driver_id: number;
  work_date: string;
  status: string;
  check_in?: string | null;
  check_out?: string | null;
  total_hours: number;
  overtime_hours: number;
  trip_count: number;
  check_in_source: string;
  note?: string | null;
  approved_by?: number | null;
  created_at?: Date | null;
  updated_at?: Date | null;
}
