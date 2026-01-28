import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SearchService } from '../search/search.service';
import { LlmService } from '../llm/llm.service';

@Injectable()
export class RecommendationsService {
  constructor(
    private prisma: PrismaService,
    private searchService: SearchService,
    private llmService: LlmService,
  ) {}

  async getRecommendations(userId: string, limit = 5) {
    try {
      // 获取用户的薄弱知识点
      const weakTags = await this.getWeakTags(userId, 3);

      if (weakTags.length === 0) {
        // 如果没有薄弱知识点，返回随机题目
        const items = await this.prisma.item.findMany({
          take: limit,
          orderBy: { createdAt: 'desc' },
        });

        return {
          items,
          rationale: '为您推荐一些练习题目',
        };
      }

      // 使用检索获取相关题目
      const searchResult = await this.searchService.semanticSearch({
        query: weakTags.join(' '),
        top_k: limit,
        filters: { tags: weakTags },
      });

      const itemIds = searchResult.hits.map((hit) => hit.item_id);
      
      // 如果没有匹配的题目，返回随机题目
      if (itemIds.length === 0) {
        const items = await this.prisma.item.findMany({
          take: limit,
          orderBy: { createdAt: 'desc' },
        });

        return {
          items,
          rationale: '为您推荐一些练习题目',
        };
      }

      const items = await this.prisma.item.findMany({
        where: {
          id: { in: itemIds },
        },
      });

      // 如果查询到的题目少于请求的数量，补充一些随机题目
      if (items.length < limit) {
        const additionalItems = await this.prisma.item.findMany({
          where: {
            id: { notIn: items.map((item) => item.id) },
          },
          take: limit - items.length,
          orderBy: { createdAt: 'desc' },
        });
        items.push(...additionalItems);
      }

      return {
        items,
        rationale: `根据您在 ${weakTags.join('、')} 方面的掌握情况推荐`,
      };
    } catch (error) {
      console.error('获取推荐题目失败:', error);
      // 如果出错，返回默认题目
      const items = await this.prisma.item.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
      });

      return {
        items,
        rationale: '为您推荐一些练习题目',
      };
    }
  }

  async createMiniPractice(userId: string, size = 5, source?: string) {
    let items = [];
    let description = '';

    // 如果指定了source为generated，则生成新题目
    if (source === 'generated') {
      // 获取用户的薄弱知识点
      const weakTags = await this.getWeakTags(userId, 3);
      
      // 如果没有薄弱知识点，使用默认知识点
      const tagsToUse = weakTags.length > 0 ? weakTags : ['词汇-基础', '阅读理解'];
      
      // 调用LLM生成题目（不捕获错误，让它直接抛出）
      const generated = await this.llmService.generateItems({
        knowledge_tags: tagsToUse,
        type: 'vocab', // 默认生成词汇题
        count: size,
        difficulty: 3,
      });

      description = generated.description;

      // 保存生成的题目到数据库
      const savedItems = await Promise.all(
        generated.items.map((item) =>
          this.prisma.item.create({
            data: {
              ...item,
              source: 'generated',
            },
          }),
        ),
      );

      items = savedItems;
    } else {
      // 否则使用推荐逻辑
      const recommendations = await this.getRecommendations(userId, size);
      items = recommendations.items;
      description = recommendations.rationale;
    }

    // 创建练习会话（这里简化处理，实际可能需要独立的 Session 表）
    const sessionId = `session_${Date.now()}_${userId}`;

    return {
      session_id: sessionId,
      items: items,
      description: description,
    };
  }

  private async getWeakTags(userId: string, limit: number): Promise<string[]> {
    const mastery = await this.prisma.knowledgeMastery.findMany({
      where: {
        userId,
        score: { lt: 0.6 },
      },
      orderBy: [{ score: 'asc' }, { lastSeenAt: 'desc' }],
      take: limit,
    });

    return mastery.map((m) => m.tag);
  }
}