import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RecommendationsService } from './recommendations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('推荐')
@Controller()
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RecommendationsController {
  constructor(private recommendationsService: RecommendationsService) {}

  @Get('recommendations')
  @ApiOperation({ summary: '获取推荐题目' })
  async getRecommendations(
    @CurrentUser('userId') userId: string,
    @Query('limit') limit = 5,
  ) {
    try {
      return await this.recommendationsService.getRecommendations(userId, limit);
    } catch (error) {
      console.error('推荐接口控制器错误:', error);
      // 返回默认推荐结果
      return {
        items: [],
        rationale: '暂时无法获取推荐题目，请稍后再试',
      };
    }
  }

  @Post('practice/mini')
  @ApiOperation({ summary: '创建迷你练习' })
  async createMiniPractice(
    @CurrentUser('userId') userId: string,
    @Body('size') size = 5,
    @Body('source') source?: string,
  ) {
    return this.recommendationsService.createMiniPractice(userId, size, source);
  }
}