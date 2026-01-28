import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiResponse } from '../dto/response.dto';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        // 如果数据已经是 ApiResponse 格式，直接返回
        if (data && typeof data === 'object' && 'code' in data) {
          return data;
        }
        // 否则包装成标准格式
        return ApiResponse.success(data);
      }),
    );
  }
}