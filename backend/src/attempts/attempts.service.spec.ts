import { Test, TestingModule } from '@nestjs/testing';
import { AttemptsService } from './attempts.service';
import { PrismaService } from '../prisma/prisma.service';
import { ItemsService } from '../items/items.service';
import { LlmService } from '../llm/llm.service';

describe('AttemptsService', () => {
  let service: AttemptsService;
  let prismaService: PrismaService;
  let itemsService: ItemsService;
  let llmService: LlmService;

  const mockPrismaService = {
    attempt: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
    },
    errorAnalysis: {
      create: jest.fn(),
      update: jest.fn(),
    },
    knowledgeMastery: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
  };

  const mockItemsService = {
    findOne: jest.fn(),
  };

  const mockLlmService = {
    analyzeError: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttemptsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: ItemsService,
          useValue: mockItemsService,
        },
        {
          provide: LlmService,
          useValue: mockLlmService,
        },
      ],
    }).compile();

    service = module.get<AttemptsService>(AttemptsService);
    prismaService = module.get<PrismaService>(PrismaService);
    itemsService = module.get<ItemsService>(ItemsService);
    llmService = module.get<LlmService>(LlmService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const mockItem = {
      id: 'item-1',
      type: 'vocab',
      stem: 'Test question',
      answer: 'A',
      tags: ['vocabulary'],
      optionsJson: { A: 'Option A', B: 'Option B' },
    };

    it('should create attempt with correct answer', async () => {
      const userId = 'user-123';
      const dto = {
        item_id: 'item-1',
        user_answer: 'A',
        latency_ms: 5000,
      };

      const mockAttempt = {
        id: 'attempt-1',
        userId,
        itemId: dto.item_id,
        userAnswer: dto.user_answer,
        isCorrect: true,
        latencyMs: dto.latency_ms,
      };

      mockItemsService.findOne.mockResolvedValue(mockItem);
      mockPrismaService.attempt.create.mockResolvedValue(mockAttempt);
      mockPrismaService.knowledgeMastery.findUnique.mockResolvedValue(null);
      mockPrismaService.knowledgeMastery.upsert.mockResolvedValue({});

      const result = await service.create(userId, dto);

      expect(result.is_correct).toBe(true);
      expect(result.correct_answer).toBe('A');
      expect(result.score).toBe(1);
      expect(mockLlmService.analyzeError).not.toHaveBeenCalled();
    });

    it('should create attempt with wrong answer without auto-generating analysis', async () => {
      const userId = 'user-123';
      const dto = {
        item_id: 'item-1',
        user_answer: 'B',
        latency_ms: 5000,
      };

      const mockAttempt = {
        id: 'attempt-1',
        userId,
        itemId: dto.item_id,
        userAnswer: dto.user_answer,
        isCorrect: false,
        latencyMs: dto.latency_ms,
      };

      mockItemsService.findOne.mockResolvedValue(mockItem);
      mockPrismaService.attempt.create.mockResolvedValue(mockAttempt);
      mockPrismaService.knowledgeMastery.findUnique.mockResolvedValue(null);
      mockPrismaService.knowledgeMastery.upsert.mockResolvedValue({});

      const result = await service.create(userId, dto);

      expect(result.is_correct).toBe(false);
      expect(result.score).toBe(0);
      // 答错后不再自动生成分析
      expect(mockLlmService.analyzeError).not.toHaveBeenCalled();
      expect(mockPrismaService.errorAnalysis.create).not.toHaveBeenCalled();
    });

    it('should generate analysis for wrong answer attempt', async () => {
      const userId = 'user-123';
      const attemptId = 'attempt-1';

      const mockAttempt = {
        id: attemptId,
        userId,
        itemId: 'item-1',
        userAnswer: 'B',
        isCorrect: false,
        latencyMs: 5000,
        item: {
          id: 'item-1',
          type: 'vocab',
          stem: 'Test question',
          answer: 'A',
        },
        analysis: null,
      };

      const mockAnalysis = {
        error_type: '词汇-同义替换误判',
        evidence: 'Test evidence',
        explanation: 'Test explanation',
        knowledge_tags: ['vocabulary'],
      };

      mockPrismaService.attempt.findUnique.mockResolvedValue(mockAttempt);
      mockLlmService.analyzeError.mockResolvedValue(mockAnalysis);
      mockPrismaService.errorAnalysis.create.mockResolvedValue({
        id: 'analysis-1',
        attemptId,
        ...mockAnalysis,
      });

      const result = await service.generateAnalysis(userId, attemptId);

      expect(result.error_type).toBe(mockAnalysis.error_type);
      expect(result.evidence).toBe(mockAnalysis.evidence);
      expect(result.explanation).toBe(mockAnalysis.explanation);
      expect(result.knowledge_tags).toEqual(mockAnalysis.knowledge_tags);
      expect(mockLlmService.analyzeError).toHaveBeenCalledWith({
        item: mockAttempt.item,
        userAnswer: mockAttempt.userAnswer,
      });
      expect(mockPrismaService.errorAnalysis.create).toHaveBeenCalled();
    });

    it('should regenerate analysis for attempt with existing analysis', async () => {
      const userId = 'user-123';
      const attemptId = 'attempt-1';

      const mockAttempt = {
        id: attemptId,
        userId,
        itemId: 'item-1',
        userAnswer: 'B',
        isCorrect: false,
        latencyMs: 5000,
        item: {
          id: 'item-1',
          type: 'vocab',
          stem: 'Test question',
          answer: 'A',
        },
        analysis: {
          id: 'analysis-1',
          errorType: '其他',
          evidence: 'Old evidence',
          explanation: 'Old explanation',
          knowledgeTags: ['old-tag'],
        },
      };

      const mockNewAnalysis = {
        error_type: '词汇-同义替换误判',
        evidence: 'New evidence',
        explanation: 'New explanation',
        knowledge_tags: ['new-tag'],
      };

      mockPrismaService.attempt.findUnique.mockResolvedValue(mockAttempt);
      mockLlmService.analyzeError.mockResolvedValue(mockNewAnalysis);
      mockPrismaService.errorAnalysis.update.mockResolvedValue({
        id: 'analysis-1',
        attemptId,
        ...mockNewAnalysis,
      });

      const result = await service.generateAnalysis(userId, attemptId);

      expect(result.error_type).toBe(mockNewAnalysis.error_type);
      expect(mockPrismaService.errorAnalysis.update).toHaveBeenCalledWith({
        where: { id: 'analysis-1' },
        data: {
          errorType: mockNewAnalysis.error_type,
          evidence: mockNewAnalysis.evidence,
          explanation: mockNewAnalysis.explanation,
          knowledgeTags: mockNewAnalysis.knowledge_tags,
        },
      });
    });

    it('should throw error if attempt not found', async () => {
      const userId = 'user-123';
      const attemptId = 'non-existent';

      mockPrismaService.attempt.findUnique.mockResolvedValue(null);

      await expect(service.generateAnalysis(userId, attemptId)).rejects.toThrow(
        '答题记录不存在',
      );
    });

    it('should throw error if user does not own the attempt', async () => {
      const userId = 'user-123';
      const attemptId = 'attempt-1';

      const mockAttempt = {
        id: attemptId,
        userId: 'different-user',
        itemId: 'item-1',
        userAnswer: 'B',
        isCorrect: false,
      };

      mockPrismaService.attempt.findUnique.mockResolvedValue(mockAttempt);

      await expect(service.generateAnalysis(userId, attemptId)).rejects.toThrow(
        '答题记录不存在',
      );
    });

    it('should update knowledge mastery for correct answer', async () => {
      const userId = 'user-123';
      const dto = {
        item_id: 'item-1',
        user_answer: 'A',
        latency_ms: 5000,
      };

      mockItemsService.findOne.mockResolvedValue(mockItem);
      mockPrismaService.attempt.create.mockResolvedValue({
        id: 'attempt-1',
        isCorrect: true,
      });
      mockPrismaService.knowledgeMastery.findUnique.mockResolvedValue(null);
      mockPrismaService.knowledgeMastery.upsert.mockResolvedValue({});

      await service.create(userId, dto);

      expect(mockPrismaService.knowledgeMastery.upsert).toHaveBeenCalled();
    });

    it('should handle case-insensitive answers', async () => {
      const userId = 'user-123';
      const dto = {
        item_id: 'item-1',
        user_answer: 'a', // lowercase
        latency_ms: 5000,
      };

      mockItemsService.findOne.mockResolvedValue(mockItem);
      mockPrismaService.attempt.create.mockResolvedValue({
        id: 'attempt-1',
        isCorrect: true,
      });
      mockPrismaService.knowledgeMastery.findUnique.mockResolvedValue(null);
      mockPrismaService.knowledgeMastery.upsert.mockResolvedValue({});

      const result = await service.create(userId, dto);

      expect(result.is_correct).toBe(true);
    });
  });

  describe('findAll', () => {
    it('should return paginated attempts', async () => {
      const mockAttempts = [
        {
          id: 'attempt-1',
          isCorrect: true,
          item: { stem: 'Question 1' },
        },
        {
          id: 'attempt-2',
          isCorrect: false,
          item: { stem: 'Question 2' },
        },
      ];

      mockPrismaService.attempt.findMany.mockResolvedValue(mockAttempts);
      mockPrismaService.attempt.count.mockResolvedValue(2);

      const result = await service.findAll({ 
        user_id: 'user-123', 
        page: 1, 
        page_size: 10 
      });

      expect(result.attempts.length).toBe(2);
      expect(result.meta.total).toBe(2);
      expect(result.meta.page).toBe(1);
    });

    it('should filter by user_id and item_id', async () => {
      mockPrismaService.attempt.findMany.mockResolvedValue([]);
      mockPrismaService.attempt.count.mockResolvedValue(0);

      await service.findAll({ 
        user_id: 'user-123', 
        item_id: 'item-456',
        page: 1, 
        page_size: 10 
      });

      expect(mockPrismaService.attempt.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: 'user-123',
            itemId: 'item-456',
          }),
        }),
      );
    });
  });
});

