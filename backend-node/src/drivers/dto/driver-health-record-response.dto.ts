export class DriverHealthRecordResponseDto {
  id: number;
  driver_id: number;
  health_cert_code: string;
  hospital_name: string;
  doctor_name?: string | null;
  issue_date: string;
  expiry_date: string;
  result: string;
  note?: string | null;
  created_at?: Date | null;
  updated_at?: Date | null;
}
