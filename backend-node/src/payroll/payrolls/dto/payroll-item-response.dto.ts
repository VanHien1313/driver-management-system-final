export class PayrollItemResponseDto {
  id: number;
  payroll_id: number;
  allowance_type_id?: number | null;
  item_type: string;
  description?: string | null;
  amount: number;
  is_deduction: boolean;
  created_at?: Date | null;
}
