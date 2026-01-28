import { Test, TestingModule } from '@nestjs/testing';
import { RecommendationsService } from './recommendations.service';
import { PrismaService } from '../prisma/prisma.service';
import { SearchService } from '../search/search.service';
import { LlmService } from '../llm/llm.service';

describe('RecommendationsService', () => {
  let service: RecommendationsService;
  let prismaService: PrismaService;
  let searchService: SearchService;
  let llmService: LlmService;

  const mockPrismaService = {
    item: {
      findMany: jest.fn(),
      create: jest.fn(),
    },
    knowledgeMastery: {
      findMany: jest.fn(),
    },
  };

  const mockSearchService = {
    semanticSearch: jest.fn(),
  };

  const mockLlmService = {
    generateItems: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecommendationsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: SearchService,
          useValue: mockSearchService,
        },
        {
          provide: LlmService,
          useValue: mockLlmService,
        },
      ],
    }).compile();

    service = module.get<RecommendationsService>(RecommendationsService);
    prismaService = module.get<PrismaService>(PrismaService);
    searchService = module.get<SearchService>(SearchService);
    llmService = module.get<LlmService>(LlmService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createMiniPractice', () => {
    it('should create mini practice with generated items when source is "generated"', async () => {
      const userId = 'user-123';
      const size = 5;
      const source = 'generated';

      const mockWeakTags = ['词汇-基础', '语法'];
      const mockGeneratedItems = [
        {
          type: 'vocab',
          stem: 'Generated question 1',
          optionsJson: { A: 'Option A', B: 'Option B' },
          answer: 'A',
          tags: ['词汇-基础'],
          difficulty: 3,
        },
        {
          type: 'vocab',
          stem: 'Generated question 2',
          optionsJson: { A: 'Option A', B: 'Option B' },
          answer: 'B',
          tags: ['语法'],
          difficulty: 3,
        },
      ];

      const mockSavedItems = mockGeneratedItems.map((item, index) => ({
        id: `item-${index}`,
        ...item,
        source: 'generated',
        createdAt: new Date(),
      }));

      mockPrismaService.knowledgeMastery.findMany.mockResolvedValue([
        { tag: '词汇-基础', score: 0.3 },
        { tag: '语法', score: 0.4 },
      ]);
      mockLlmService.generateItems.mockResolvedValue(mockGeneratedItems);
      mockPrismaService.item.create
        .mockResolvedValueOnce(mockSavedItems[0])
        .mockResolvedValueOnce(mockSavedItems[1]);

      const result = await service.createMiniPractice(userId, size, source);

      expect(result.items).toHaveLength(2);
      expect(result.items[0].source).toBe('generated');
      expect(mockLlmService.generateItems).toHaveBeenCalledWith({
        knowledge_tags: mockWeakTags,
        type: 'vocab',
        count: size,
        difficulty: 3,
      });
      expect(mockPrismaService.item.create).toHaveBeenCalledTimes(2);
    });

    it('should use default tags when user has no weak tags', async () => {
      const userId = 'user-123';
      const size = 5;
      const source = 'generated';

      mockPrismaService.knowledgeMastery.findMany.mockResolvedValue([]);
      mockLlmService.generateItems.mockResolvedValue([]);

      await service.createMiniPractice(userId, size, source);

      expect(mockLlmService.generateItems).toHaveBeenCalledWith(
        expect.objectContaining({
          knowledge_tags: ['词汇-基础', '阅读理解'],
        }),
      );
    });

    it('should throw error when LLM generation fails', async () => {
      const userId = 'user-123';
      const size = 5;
      const source = 'generated';

      mockPrismaService.knowledgeMastery.findMany.mockResolvedValue([]);
      mockLlmService.generateItems.mockRejectedValue(
        new Error('LLM generation failed'),
      );

      await expect(
        service.createMiniPractice(userId, size, source),
      ).rejects.toThrow('LLM generation failed');
    });

    it('should use recommendation logic when source is not "generated"', async () => {
      const userId = 'user-123';
      const size = 5;

      const mockItems = [
        {
          id: 'item-1',
          type: 'vocab',
          stem: 'Question 1',
          answer: 'A',
          tags: ['vocabulary'],
        },
        {
          id: 'item-2',
          type: 'reading',
          stem: 'Question 2',
          answer: 'B',
          tags: ['reading'],
        },
      ];

      mockPrismaService.knowledgeMastery.findMany.mockResolvedValue([
        { tag: 'vocabulary', score: 0.3 },
      ]);
      mockSearchService.semanticSearch.mockResolvedValue({
        hits: [{ item_id: 'item-1' }, { item_id: 'item-2' }],
      });
      // 第一次调用返回匹配的题目，第二次调用返回补充的题目
      mockPrismaService.item.findMany
        .mockResolvedValueOnce(mockItems)
        .mockResolvedValueOnce([]); // 不需要补充

      const result = await service.createMiniPractice(userId, size);

      expect(result.items.length).toBeGreaterThanOrEqual(2);
      expect(mockLlmService.generateItems).not.toHaveBeenCalled();
      expect(mockSearchService.semanticSearch).toHaveBeenCalled();
    });
  });

  describe('getRecommendations', () => {
    it('should return recommendations based on weak tags', async () => {
      const userId = 'user-123';
      const limit = 5;

      const mockItems = [
        { id: 'item-1', stem: 'Question 1' },
        { id: 'item-2', stem: 'Question 2' },
      ];

      mockPrismaService.knowledgeMastery.findMany.mockResolvedValue([
        { tag: 'vocabulary', score: 0.3 },
      ]);
      mockSearchService.semanticSearch.mockResolvedValue({
        hits: [{ item_id: 'item-1' }, { item_id: 'item-2' }],
      });
      // 第一次调用返回匹配的题目，第二次调用返回补充的题目（如果需要）
      mockPrismaService.item.findMany
        .mockResolvedValueOnce(mockItems)
        .mockResolvedValueOnce([]); // 不需要补充

      const result = await service.getRecommendations(userId, limit);

      expect(result.items.length).toBeGreaterThanOrEqual(2);
      expect(result.rationale).toContain('vocabulary');
    });

    it('should return random items when no weak tags exist', async () => {
      const userId = 'user-123';
      const limit = 5;

      const mockItems = [{ id: 'item-1', stem: 'Question 1' }];

      mockPrismaService.knowledgeMastery.findMany.mockResolvedValue([]);
      mockPrismaService.item.findMany.mockResolvedValue(mockItems);

      const result = await service.getRecommendations(userId, limit);

      expect(result.items).toHaveLength(1);
      expect(result.rationale).toBe('为您推荐一些练习题目');
    });
  });
});

