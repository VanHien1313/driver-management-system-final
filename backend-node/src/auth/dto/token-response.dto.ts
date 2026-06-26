export class TokenResponseDto {
  access_token: string;
  token_type: 'bearer';
  user: {
    id: number;
    username: string;
    email?: string | null;
    full_name: string;
    role: string;
    role_id: number;
    permissions: string[];
  };
  user_id?: number;
  full_name?: string;
  role?: string;
  role_id?: number;
  permissions?: string[];
}
