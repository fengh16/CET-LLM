import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('看板')
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get('mastery')
  @ApiOperation({ summary: '获取知识点掌握度' })
  async getMastery(@CurrentUser('userId') userId: string) {
    return this.dashboardService.getMastery(userId);
  }

  @Get('errors/book')
  @ApiOperation({ summary: '获取错题本' })
  async getErrorsBook(
    @CurrentUser('userId') userId: string,
    @Query('tag') tag?: string,
    @Query('page') page?: string,
    @Query('page_size') pageSize?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const pageSizeNum = pageSize ? parseInt(pageSize, 10) : 20;
    return this.dashboardService.getErrorsBook(userId, tag, pageNum, pageSizeNum);
  }
}