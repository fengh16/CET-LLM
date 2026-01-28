import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAttemptDto {
  @ApiProperty()
  @IsString()
  item_id: string;

  @ApiProperty()
  @IsString()
  user_answer: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  latency_ms?: number;
}

export class QueryAttemptsDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  user_id?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  item_id?: string;

  @ApiProperty({ required: false, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiProperty({ required: false, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page_size?: number;
}