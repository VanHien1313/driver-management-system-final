import { HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { buildErrorResponse } from '../common/utils/error-response';
import { UserOutDto } from './dto/user-out.dto';

type AuthUserEntity = {
  id: number;
  username: string;
  email: string | null;
  full_name: string | null;
  role_id: number;
};

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwtService: JwtService) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.users.findFirst({
      where: {
        is_deleted: false,
        status: 'active',
        OR: [{ username: dto.username }, { email: dto.username }],
      },
    });

    if (!user) {
      throw new UnauthorizedException(
        buildErrorResponse('INVALID_CREDENTIALS', 'Sai tên đăng nhập hoặc mật khẩu')
      );
    }

    if (user.locked_until && user.locked_until > new Date()) {
      throw new HttpException(buildErrorResponse('ACCOUNT_LOCKED', 'Tài khoản bị khóa'), 423);
    }

    const passwordValid = await this.verifyPassword(
      dto.password,
      user.password_hash
    );

    if (!passwordValid) {
      const failedCount = (user.failed_login_count ?? 0) + 1;
      await this.prisma.users.update({
        where: { id: user.id },
        data: { failed_login_count: failedCount },
      });

      throw new UnauthorizedException(
        buildErrorResponse('INVALID_CREDENTIALS', 'Sai tên đăng nhập hoặc mật khẩu')
      );
    }

    await this.prisma.users.update({
      where: { id: user.id },
      data: { failed_login_count: 0, last_login: new Date() },
    });

    const token = this.jwtService.sign({ sub: String(user.id), role_id: user.role_id });
    const authUser = await this.buildAuthUserResponse(user);

    return {
      access_token: token,
      token_type: 'bearer',
      user: authUser,
      user_id: user.id,
      full_name: authUser.full_name,
      role: authUser.role,
      role_id: authUser.role_id,
      permissions: authUser.permissions,
    };
  }

  async getMe(userId: number): Promise<UserOutDto> {
    const user = await this.prisma.users.findFirst({
      where: { id: userId, status: 'active', is_deleted: false },
    });

    return this.buildAuthUserResponse(user);
  }

  private async getUserPermissions(roleId: number): Promise<string[]> {
    const rolePermissions = await this.prisma.role_permissions.findMany({
      where: { role_id: roleId },
      include: { permissions: true },
    });

    return rolePermissions
      .map((rolePermission) => rolePermission.permissions?.permission_name)
      .filter((permission): permission is string => Boolean(permission))
      .sort((a, b) => a.localeCompare(b));
  }

  private async buildAuthUserResponse(user: AuthUserEntity | null): Promise<UserOutDto> {
    if (!user) {
      throw new UnauthorizedException(
        buildErrorResponse('NOT_AUTHENTICATED', 'Vui lÃ²ng Ä‘Äƒng nháº­p.')
      );
    }

    const role = await this.prisma.roles.findUnique({ where: { id: user.role_id } });
    const permissions = await this.getUserPermissions(user.role_id);

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name || user.username,
      role: role?.role_name ?? 'user',
      role_id: user.role_id,
      permissions,
    };
  }

  private async verifyPassword(plain: string, hashed: string) {
    return bcrypt.compare(plain, hashed);
  }
}
