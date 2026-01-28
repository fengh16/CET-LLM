import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsOptional, IsObject } from 'class-validator';

export class CreateUserDto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  passwordHash: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  nickname?: string;
}

export class UpdateUserDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  nickname?: string;

  @ApiProperty({ required: false, example: 'CET4' })
  @IsOptional()
  @IsString()
  levelEstimate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  prefs?: any;
}