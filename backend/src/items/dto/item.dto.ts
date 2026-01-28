import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsArray,
  IsNumber,
  Min,
  Max,
  IsObject,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateItemDto {
  @ApiProperty({ example: 'vocab' })
  @IsString()
  @IsIn(['vocab', 'reading', 'cloze', 'listening'])
  type: string;

  @ApiProperty()
  @IsString()
  stem: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  optionsJson?: any;

  @ApiProperty()
  @IsString()
  answer: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  tags: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  source?: string;

  @ApiProperty({ required: false, minimum: 1, maximum: 5 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  difficulty?: number;
}

export class QueryItemsDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  tags?: string | string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  source?: string;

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

export class GenerateItemsDto {
  @ApiProperty({ type: [String], example: ['词汇-同义替换', '动词辨析'] })
  @IsArray()
  @IsString({ each: true })
  knowledge_tags: string[];

  @ApiProperty({ example: 'vocab' })
  @IsString()
  @IsIn(['vocab', 'reading', 'cloze'])
  type: string;

  @ApiProperty({ example: 3 })
  @IsNumber()
  @Min(1)
  @Max(10)
  count: number;

  @ApiProperty({ required: false, minimum: 1, maximum: 5 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  difficulty?: number;
}