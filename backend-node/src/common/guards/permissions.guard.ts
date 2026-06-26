import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../database/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { buildErrorResponse } from '../utils/error-response';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector, private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required || required.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as { role_id?: number } | undefined;

    if (!user?.role_id) {
      throw new ForbiddenException(
        buildErrorResponse('PERMISSION_DENIED', 'Bạn không có quyền thực hiện chức năng này.')
      );
    }

    const rolePermissions = await this.prisma.role_permissions.findMany({
      where: { role_id: user.role_id },
      include: { permissions: true },
    });

    const allowed = new Set(rolePermissions.map((rp) => rp.permissions.permission_name));
    const missing = required.filter((p) => !allowed.has(p));

    if (missing.length > 0) {
      throw new ForbiddenException(
        buildErrorResponse('PERMISSION_DENIED', 'Bạn không có quyền thực hiện chức năng này.')
      );
    }

    return true;
  }
}
