import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService) {}

  async semanticSearch(query: {
    query: string;
    top_k?: number;
    filters?: { tags?: string[] };
  }) {
    const { top_k = 10, filters } = query;

    // TODO: 实现真正的向量检索
    // 目前使用简单的标签匹配
    const where: any = {};
    if (filters?.tags) {
      where.tags = {
        hasSome: filters.tags,
      };
    }

    const items = await this.prisma.item.findMany({
      where,
      take: top_k,
      orderBy: { createdAt: 'desc' },
    });

    return {
      hits: items.map((item) => ({
        item_id: item.id,
        score: 0.85, // Mock score
      })),
    };
  }

  async createEmbedding(params: {
    object_id: string;
    type: string;
    text: string;
  }) {
    // TODO: 调用 embedding API 生成向量
    // 目前返回 mock ID
    return {
      embedding_id: `emb_${Date.now()}`,
    };
  }
}