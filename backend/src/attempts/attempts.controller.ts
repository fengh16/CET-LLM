import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AttemptsService } from './attempts.service';
import { CreateAttemptDto, QueryAttemptsDto } from './dto/attempt.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('答题记录')
@Controller('attempts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AttemptsController {
  constructor(private attemptsService: AttemptsService) {}

  @Post()
  @ApiOperation({ summary: '提交答题' })
  async create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateAttemptDto,
  ) {
    return this.attemptsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: '获取答题记录列表' })
  async findAll(@Query() query: QueryAttemptsDto) {
    return this.attemptsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取单条答题记录' })
  async findOne(@Param('id') id: string) {
    return this.attemptsService.findOne(id);
  }

  @Post(':id/analyze')
  @ApiOperation({ summary: '生成或重新生成错因分析' })
  async generateAnalysis(
    @CurrentUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.attemptsService.generateAnalysis(userId, id);
  }
}