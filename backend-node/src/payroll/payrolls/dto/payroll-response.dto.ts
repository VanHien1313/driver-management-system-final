export class PayrollResponseDto {
  id: number;
  driver_id: number;
  period_id: number;
  base_salary: number;
  trip_count: number;
  overtime_pay: number;
  allowance_total: number;
  bonus_total: number;
  penalty_total: number;
  insurance_amount: number;
  tax_amount: number;
  gross_salary?: number | null;
  net_salary: number;
  status: string;
  approved_by?: number | null;
  approved_at?: Date | null;
  paid_at?: Date | null;
  created_at?: Date | null;
  updated_at?: Date | null;
  created_by?: number | null;
  updated_by?: number | null;
}
