export class DriverContractResponseDto {
  id: number;
  driver_id: number;
  contract_code: string;
  contract_type: string;
  start_date: string;
  end_date?: string | null;
  probation_end_date?: string | null;
  base_salary: number;
  position?: string | null;
  signed_at?: string | null;
  status: string;
  created_at?: Date | null;
  updated_at?: Date | null;
}
