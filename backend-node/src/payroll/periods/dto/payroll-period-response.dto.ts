export class PayrollPeriodResponseDto {
  id: number;
  month: number;
  year: number;
  start_date: string;
  end_date: string;
  status: string;
  total_drivers_paid?: number | null;
  closed_at?: Date | null;
  closed_by?: number | null;
  created_at?: Date | null;
}
