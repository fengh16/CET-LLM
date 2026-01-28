import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getMastery(userId: string) {
    // 获取所有知识点掌握度
    const mastery = await this.prisma.knowledgeMastery.findMany({
      where: { userId },
      orderBy: { score: 'asc' },
    });

    // 获取最弱的知识点
    const topWeak = mastery
      .filter((m) => m.score < 0.6)
      .slice(0, 5)
      .map((m) => m.tag);

    // 获取最近 30 天的正确率趋势
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const attempts = await this.prisma.attempt.findMany({
      where: {
        userId,
        createdAt: { gte: thirtyDaysAgo },
      },
      orderBy: { createdAt: 'asc' },
    });

    // 按日期分组计算正确率
    const dailyStats = new Map<string, { correct: number; total: number }>();

    for (const attempt of attempts) {
      const date = attempt.createdAt.toISOString().split('T')[0];
      const stats = dailyStats.get(date) || { correct: 0, total: 0 };
      stats.total++;
      if (attempt.isCorrect) stats.correct++;
      dailyStats.set(date, stats);
    }

    const trend = Array.from(dailyStats.entries()).map(([date, stats]) => ({
      date,
      correct_rate: stats.total > 0 ? stats.correct / stats.total : 0,
    }));

    return {
      mastery: mastery.map((m) => ({
        tag: m.tag,
        score: m.score,
        last_seen_at: m.lastSeenAt,
      })),
      top_weak: topWeak,
      trend,
    };
  }

  async getErrorsBook(userId: string, tag?: string, page = 1, pageSize = 20) {
    try {
      console.log(`[getErrorsBook] 开始查询`);
      console.log(`[getErrorsBook] userId: ${userId} (类型: ${typeof userId})`);
      console.log(`[getErrorsBook] tag: ${tag} (类型: ${typeof tag})`);
      console.log(`[getErrorsBook] page: ${page} (类型: ${typeof page})`);
      console.log(`[getErrorsBook] pageSize: ${pageSize} (类型: ${typeof pageSize})`);
      
      const where: any = {
        userId,
        isCorrect: false,
      };
      
      console.log(`[getErrorsBook] 查询条件:`, JSON.stringify(where, null, 2));

      // 如果需要按标签过滤，先找到相关的 ErrorAnalysis
      if (tag) {
        const analysisWithTag = await this.prisma.errorAnalysis.findMany({
          where: {
            knowledgeTags: {
              has: tag,
            },
          },
          select: {
            attemptId: true,
          },
        });

        const attemptIds = analysisWithTag.map((a) => a.attemptId);
        where.id = { in: attemptIds };
      }

      const [attempts, total] = await Promise.all([
        this.prisma.attempt.findMany({
          where,
          include: {
            item: true,
            analysis: true,
          },
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.attempt.count({ where }),
      ]);

      console.log(`[getErrorsBook] 查询结果 - total: ${total}, attempts: ${attempts.length}`);

      return {
        items: attempts.map((attempt) => ({
          attempt_id: attempt.id,
          item: attempt.item,
          user_answer: attempt.userAnswer,
          analysis: attempt.analysis ? {
            error_type: attempt.analysis.errorType,
            evidence: attempt.analysis.evidence,
            explanation: attempt.analysis.explanation,
            knowledge_tags: attempt.analysis.knowledgeTags,
          } : null,
        })),
        meta: {
          page,
          page_size: pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      };
    } catch (error) {
      console.error('[getErrorsBook] 获取错题本失败:', error);
      console.error('[getErrorsBook] 错误详情:', error.message, error.stack);
      // 如果出错，返回空结果
      return {
        items: [],
        meta: {
          page,
          page_size: pageSize,
          total: 0,
          totalPages: 0,
        },
      };
    }
  }
}