export class MeProfileUserResponseDto {
  id: number;
  username: string;
  full_name: string;
  email: string | null;
  role: string;
}

export class MeProfileDriverResponseDto {
  id: number;
  driver_code: string;
  full_name: string;
  date_of_birth: string | null;
  gender: string | null;
  citizen_id_masked: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  status: string | null;
}

export class MeProfileLicenseResponseDto {
  id: number;
  license_number: string;
  license_class: string;
  issue_date: string;
  expiry_date: string;
  issuing_authority: string | null;
  status: string;
}

export class MeProfileResponseDto {
  user: MeProfileUserResponseDto;
  driver: MeProfileDriverResponseDto;
  license: MeProfileLicenseResponseDto | null;
}
