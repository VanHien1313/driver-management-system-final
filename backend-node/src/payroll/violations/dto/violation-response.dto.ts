export class ViolationResponseDto {
  id: number;
  driver_id: number;
  violation_code?: string | null;
  violation_date: string;
  content: string;
  level: string;
  penalty_amount: number;
  action?: string | null;
  status: string;
  resolved_at?: Date | null;
  is_appealed: boolean;
  created_at?: Date | null;
  updated_at?: Date | null;
  created_by?: number | null;
}
