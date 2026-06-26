export class DriverLicenseResponseDto {
  id: number;
  driver_id: number;
  license_number: string;
  license_class: string;
  issue_date: string;
  expiry_date: string;
  issuing_authority?: string | null;
  status: string;
  created_at?: Date | null;
  updated_at?: Date | null;
}
