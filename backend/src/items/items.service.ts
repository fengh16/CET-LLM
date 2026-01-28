import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateItemDto, QueryItemsDto, GenerateItemsDto } from './dto/item.dto';
import { LlmService } from '../llm/llm.service';

@Injectable()
export class ItemsService {
  constructor(
    private prisma: PrismaService,
    private llmService: LlmService,
  ) {}

  async findAll(query: QueryItemsDto) {
    const {
      type,
      tags,
      source,
      page = 1,
      page_size = 20,
    } = query;

    const where: any = {};
    if (type) where.type = type;
    if (source) where.source = source;
    if (tags) {
      where.tags = {
        hasSome: Array.isArray(tags) ? tags : [tags],
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.item.findMany({
        where,
        skip: (page - 1) * page_size,
        take: page_size,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.item.count({ where }),
    ]);

    return {
      items,
      meta: {
        page,
        page_size,
        total,
        totalPages: Math.ceil(total / page_size),
      },
    };
  }

  async findOne(id: string) {
    const item = await this.prisma.item.findUnique({
      where: { id },
    });

    if (!item) {
      throw new NotFoundException('题目不存在');
    }

    return item;
  }

  async create(dto: CreateItemDto) {
    const item = await this.prisma.item.create({
      data: {
        ...dto,
        optionsJson: dto.optionsJson || null,
      },
    });

    return { id: item.id };
  }

  async generate(dto: GenerateItemsDto) {
    // 调用 LLM 生成题目
    const result = await this.llmService.generateItems(dto);

    // 保存到数据库
    const createdItems = await Promise.all(
      result.items.map((item) =>
        this.prisma.item.create({
          data: {
            ...item,
            source: 'generated',
          },
        }),
      ),
    );

    return { 
      items: createdItems,
      description: result.description
    };
  }
}