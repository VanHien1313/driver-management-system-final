export class LeaveRequestResponseDto {
  id: number;
  driver_id: number;
  leave_type: string;
  start_date: string;
  end_date: string;
  leave_days?: number | null;
  reason?: string | null;
  status: string;
  approved_by?: number | null;
  approved_at?: Date | null;
  rejected_reason?: string | null;
  created_at?: Date | null;
  updated_at?: Date | null;
}
