export type DriverUserInfo = {
  id?: number;
  username?: string | null;
  email?: string | null;
  status?: string | null;
};

export class DriverResponseDto {
  id: number;
  driver_code: string;
  full_name: string;
  date_of_birth: Date;
  gender: string;
  citizen_id: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  emergency_contact?: string | null;
  emergency_phone?: string | null;
  hire_date: Date;
  termination_date?: Date | null;
  status: string;
  user_id?: number | null;
  created_at?: Date | null;
  updated_at?: Date | null;
  user_info?: DriverUserInfo | null;
}
