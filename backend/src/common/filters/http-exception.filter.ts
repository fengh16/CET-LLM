import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiResponse } from '../dto/response.dto';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = '服务器内部错误';
    let code = 5001;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object') {
        message =
          (exceptionResponse as any).message || exception.message;
      } else {
        message = exceptionResponse;
      }

      // 映射 HTTP 状态码到业务错误码
      switch (status) {
        case HttpStatus.UNAUTHORIZED:
          code = 1001;
          break;
        case HttpStatus.BAD_REQUEST:
          code = 2001;
          break;
        case HttpStatus.NOT_FOUND:
          code = 3001;
          break;
        default:
          code = 5001;
      }
    }

    const errorResponse = ApiResponse.error(code, message);

    response.status(status).json(errorResponse);
  }
}