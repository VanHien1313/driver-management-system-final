export class PayrollSummaryResponseDto {
  driver_code: string;
  full_name: string;
  month: number;
  year: number;
  base_salary: number;
  overtime_pay: number;
  allowance_total: number;
  bonus_total: number;
  penalty_total: number;
  insurance_amount: number;
  tax_amount: number;
  gross_salary?: number | null;
  net_salary: number;
  payroll_status: string;
  approved_at?: Date | null;
  approved_by_name?: string | null;
}
