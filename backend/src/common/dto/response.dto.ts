import { ApiProperty } from '@nestjs/swagger';

export class ApiResponse<T = any> {
  @ApiProperty({ description: '响应代码，0 表示成功' })
  code: number;

  @ApiProperty({ description: '响应消息' })
  msg: string;

  @ApiProperty({ description: '响应数据' })
  data?: T;

  @ApiProperty({ description: '请求 ID，用于追踪' })
  requestId?: string;

  static success<T>(data?: T, msg = '操作成功'): ApiResponse<T> {
    return {
      code: 0,
      msg,
      data,
    };
  }

  static error(code: number, msg: string): ApiResponse {
    return {
      code,
      msg,
    };
  }
}

export class PaginationMeta {
  @ApiProperty()
  page: number;

  @ApiProperty()
  pageSize: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  totalPages: number;
}

export class PaginatedResponse<T> {
  @ApiProperty()
  items: T[];

  @ApiProperty()
  meta: PaginationMeta;
}