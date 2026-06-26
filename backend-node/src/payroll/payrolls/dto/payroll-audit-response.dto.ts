export class PayrollAuditResponseDto {
  id: string;
  payroll_id: number;
  driver_id: number;
  period_id: number;
  action: string;
  old_net?: number | null;
  new_net?: number | null;
  changed_by?: number | null;
  change_note?: string | null;
  created_at?: Date | null;
}
