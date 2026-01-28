import { Test, TestingModule } from '@nestjs/testing';
import { DashboardService } from './dashboard.service';
import { PrismaService } from '../prisma/prisma.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    attempt: {
      findMany: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
      groupBy: jest.fn(),
    },
    knowledgeMastery: {
      findMany: jest.fn(),
    },
    errorAnalysis: {
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getMastery', () => {
    it('should return mastery data with top weak tags', async () => {
      const userId = 'user-123';
      const mockMastery = [
        { tag: 'vocabulary', score: 0.3, lastSeenAt: new Date() },
        { tag: 'grammar', score: 0.7, lastSeenAt: new Date() },
      ];
      const mockAttempts = [
        { 
          id: 'attempt-1', 
          isCorrect: true, 
          createdAt: new Date('2024-01-01') 
        },
        { 
          id: 'attempt-2', 
          isCorrect: false, 
          createdAt: new Date('2024-01-01') 
        },
      ];

      mockPrismaService.knowledgeMastery.findMany.mockResolvedValue(mockMastery);
      mockPrismaService.attempt.findMany.mockResolvedValue(mockAttempts);

      const result = await service.getMastery(userId);

      expect(result.mastery).toEqual(
        mockMastery.map((m) => ({
          tag: m.tag,
          score: m.score,
          last_seen_at: m.lastSeenAt,
        })),
      );
      expect(result.top_weak).toEqual(['vocabulary']);
      expect(result.trend.length).toBeGreaterThan(0);
    });

    it('should handle empty mastery data', async () => {
      const userId = 'user-123';
      mockPrismaService.knowledgeMastery.findMany.mockResolvedValue([]);
      mockPrismaService.attempt.findMany.mockResolvedValue([]);

      const result = await service.getMastery(userId);

      expect(result.mastery).toEqual([]);
      expect(result.top_weak).toEqual([]);
      expect(result.trend).toEqual([]);
    });
  });

  describe('getErrorsBook', () => {
    it('should return paginated error items', async () => {
      const userId = 'user-123';
      const mockAttempts = [
        {
          id: 'attempt-1',
          item: {
            id: 'item-1',
            stem: 'Test question',
            type: 'vocab',
            answer: 'A',
            tags: ['vocabulary'],
          },
          analysis: {
            errorType: 'vocabulary-synonym',
            evidence: 'Test evidence',
            explanation: 'Test explanation',
            knowledgeTags: ['vocabulary'],
          },
        },
      ];

      mockPrismaService.attempt.findMany.mockResolvedValue(mockAttempts);
      mockPrismaService.attempt.count.mockResolvedValue(1);

      const result = await service.getErrorsBook(userId, undefined, 1, 20);

      expect(result.items.length).toBe(1);
      expect(result.items[0].attempt_id).toBe('attempt-1');
      expect(result.items[0].analysis).toBeDefined();
      expect(result.meta.total).toBe(1);
    });

    it('should filter by tag when provided', async () => {
      const userId = 'user-123';
      const tag = 'vocabulary';

      mockPrismaService.errorAnalysis.findMany.mockResolvedValue([
        { attemptId: 'attempt-1' },
      ]);
      mockPrismaService.attempt.findMany.mockResolvedValue([]);
      mockPrismaService.attempt.count.mockResolvedValue(0);

      await service.getErrorsBook(userId, tag, 1, 20);

      expect(mockPrismaService.errorAnalysis.findMany).toHaveBeenCalledWith({
        where: {
          knowledgeTags: {
            has: tag,
          },
        },
        select: {
          attemptId: true,
        },
      });
    });

    it('should handle errors gracefully', async () => {
      const userId = 'user-123';
      mockPrismaService.attempt.findMany.mockRejectedValue(
        new Error('Database error'),
      );

      const result = await service.getErrorsBook(userId);

      expect(result.items).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it('should return correct pagination meta', async () => {
      const userId = 'user-123';
      mockPrismaService.attempt.findMany.mockResolvedValue([]);
      mockPrismaService.attempt.count.mockResolvedValue(50);

      const result = await service.getErrorsBook(userId, undefined, 2, 20);

      expect(result.meta.page).toBe(2);
      expect(result.meta.page_size).toBe(20);
      expect(result.meta.total).toBe(50);
      expect(result.meta.totalPages).toBe(3);
    });
  });
});

