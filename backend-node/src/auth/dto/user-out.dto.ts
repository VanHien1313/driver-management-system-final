export class UserOutDto {
  id: number;
  username: string;
  email?: string | null;
  full_name?: string | null;
  role: string;
  role_id: number;
  permissions: string[];
}
