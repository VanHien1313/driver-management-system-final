import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { buildErrorResponse } from '../utils/error-response';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(
    err: any,
    user: any,
    info: any,
    context: ExecutionContext,
    status?: any,
  ): TUser {
    if (err) {
      throw err;
    }

    if (user) {
      return user as TUser;
    }

    if (info?.name === 'TokenExpiredError') {
      throw new UnauthorizedException(
        buildErrorResponse(
          'SESSION_EXPIRED',
          'Phiên đăng nhập đã hết hạn !!',
        ),
      );
    }

    if (info?.name === 'JsonWebTokenError' || info?.name === 'NotBeforeError') {
      throw new UnauthorizedException(
        buildErrorResponse(
          'INVALID_TOKEN',
          'Không thể xác thực tài khoản. Vui lòng đăng nhập lại.',
        ),
      );
    }

    throw new UnauthorizedException(
      buildErrorResponse('NOT_AUTHENTICATED', 'Vui lòng đăng nhập.'),
    );
  }
}