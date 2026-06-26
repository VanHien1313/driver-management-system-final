import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { buildErrorResponse } from '../utils/error-response';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'object' && res && 'code' in res && 'message' in res) {
        response.status(status).json(res);
        return;
      }

      const fallback = this.mapStatusToError(status);
      response.status(status).json(fallback);
      return;
    }

    response
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json(buildErrorResponse('INTERNAL_SERVER_ERROR', 'Lỗi hệ thống'));
  }

  private mapStatusToError(status: number) {
    switch (status) {
      case HttpStatus.UNAUTHORIZED:
        return buildErrorResponse('NOT_AUTHENTICATED', 'Vui lòng đăng nhập.');
      case HttpStatus.FORBIDDEN:
        return buildErrorResponse('PERMISSION_DENIED', 'Bạn không có quyền thực hiện chức năng này.');
      case HttpStatus.NOT_FOUND:
        return buildErrorResponse('NOT_FOUND', 'Không tìm thấy tài nguyên.');
      default:
        return buildErrorResponse('INTERNAL_SERVER_ERROR', 'Lỗi hệ thống');
    }
  }
}
