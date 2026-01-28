import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAttemptDto, QueryAttemptsDto } from './dto/attempt.dto';
import { ItemsService } from '../items/items.service';
import { LlmService } from '../llm/llm.service';

@Injectable()
export class AttemptsService {
  constructor(
    private prisma: PrismaService,
    private itemsService: ItemsService,
    private llmService: LlmService,
  ) {}

  async create(userId: string, dto: CreateAttemptDto) {
    // 获取题目
    const item = await this.itemsService.findOne(dto.item_id);

    // 判断答案是否正确
    const isCorrect = this.checkAnswer(dto.user_answer, item.answer);

    // 创建答题记录
    const attempt = await this.prisma.attempt.create({
      data: {
        userId,
        itemId: dto.item_id,
        userAnswer: dto.user_answer,
        isCorrect,
        latencyMs: dto.latency_ms,
      },
    });

    console.log(`[Attempt创建] attemptId: ${attempt.id}, userId: ${userId}, isCorrect: ${isCorrect}`);

    // 更新知识点掌握度
    if (isCorrect) {
      // 正确答题，更新相关知识点掌握度
      await this.updateMastery(userId, item.tags, true);
    } else {
      // 答错，如果题目有标签，也更新掌握度（降低）
      if (item.tags && item.tags.length > 0) {
        await this.updateMastery(userId, item.tags, false);
      }
    }

    return {
      attempt_id: attempt.id,
      is_correct: isCorrect,
      correct_answer: item.answer,
      score: isCorrect ? 1 : 0,
    };
  }

  private checkAnswer(userAnswer: string, correctAnswer: string): boolean {
    return userAnswer.trim().toLowerCase() === correctAnswer.trim().toLowerCase();
  }

  private async updateMastery(
    userId: string,
    tags: string[],
    isCorrect: boolean,
  ) {
    const alpha = 0.3; // EWMA 平滑系数

    for (const tag of tags) {
      const existing = await this.prisma.knowledgeMastery.findUnique({
        where: {
          userId_tag: { userId, tag },
        },
      });

      const currentScore = existing?.score || 0.5;
      const newScore = alpha * (isCorrect ? 1 : 0) + (1 - alpha) * currentScore;

      await this.prisma.knowledgeMastery.upsert({
        where: {
          userId_tag: { userId, tag },
        },
        create: {
          userId,
          tag,
          score: newScore,
          lastSeenAt: new Date(),
        },
        update: {
          score: newScore,
          lastSeenAt: new Date(),
        },
      });
    }
  }

  async findAll(query: QueryAttemptsDto) {
    const { user_id, item_id, page = 1, page_size = 20 } = query;

    const where: any = {};
    if (user_id) where.userId = user_id;
    if (item_id) where.itemId = item_id;

    const [attempts, total] = await Promise.all([
      this.prisma.attempt.findMany({
        where,
        include: {
          item: true,
          analysis: true,
        },
        skip: (page - 1) * page_size,
        take: page_size,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.attempt.count({ where }),
    ]);

    return {
      attempts,
      meta: {
        page,
        page_size,
        total,
        totalPages: Math.ceil(total / page_size),
      },
    };
  }

  async findOne(id: string) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id },
      include: {
        item: true,
        analysis: true,
      },
    });

    if (!attempt) {
      throw new NotFoundException('答题记录不存在');
    }

    return attempt;
  }

  async generateAnalysis(userId: string, attemptId: string) {
    // 获取答题记录
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        item: true,
        analysis: true,
      },
    });

    if (!attempt) {
      throw new NotFoundException('答题记录不存在');
    }

    // 验证用户权限
    if (attempt.userId !== userId) {
      throw new NotFoundException('答题记录不存在');
    }

    // 如果答对了，不生成分析
    if (attempt.isCorrect) {
      return {
        error: '该题答对了，无需错因分析',
      };
    }

    // 调用 LLM 生成新的错因分析
    const analysis = (await this.llmService.analyzeError({
      item: attempt.item,
      userAnswer: attempt.userAnswer,
    })) as {
      error_type: string;
      evidence: string;
      explanation: string;
      knowledge_tags: string[];
    };

    // 如果已有分析，则更新；否则创建新的
    if (attempt.analysis) {
      await this.prisma.errorAnalysis.update({
        where: { id: attempt.analysis.id },
        data: {
          errorType: analysis.error_type,
          evidence: analysis.evidence,
          explanation: analysis.explanation,
          knowledgeTags: analysis.knowledge_tags,
        },
      });
    } else {
      await this.prisma.errorAnalysis.create({
        data: {
          attemptId: attempt.id,
          errorType: analysis.error_type,
          evidence: analysis.evidence,
          explanation: analysis.explanation,
          knowledgeTags: analysis.knowledge_tags,
        },
      });
    }

    return {
      error_type: analysis.error_type,
      evidence: analysis.evidence,
      explanation: analysis.explanation,
      knowledge_tags: analysis.knowledge_tags,
    };
  }
}