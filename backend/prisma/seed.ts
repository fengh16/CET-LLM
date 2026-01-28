import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('开始导入种子数据...');

  // 创建示例用户
  const hashedPassword = await bcrypt.hash('password123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      email: 'test@example.com',
      passwordHash: hashedPassword,
      nickname: '测试用户',
      levelEstimate: 'CET4',
      prefs: {},
    },
  });

  console.log('创建用户:', user.email);

  // 创建示例题目
  const items = [
    {
      type: 'vocab',
      stem: 'The company decided to _____ the new product line after poor sales.',
      optionsJson: {
        A: 'abandon',
        B: 'promote',
        C: 'expand',
        D: 'maintain',
      },
      answer: 'A',
      tags: ['词汇-同义替换', '动词辨析', '商务英语'],
      source: 'imported',
      difficulty: 3,
    },
    {
      type: 'reading',
      stem: 'According to the passage, what is the main reason for climate change?\n\nPassage: Scientists have long debated the causes of climate change. While natural factors play a role, the overwhelming consensus is that human activities, particularly the burning of fossil fuels, are the primary driver of recent global warming.',
      optionsJson: {
        A: 'Natural factors only',
        B: 'Human activities, especially fossil fuel use',
        C: 'Solar radiation changes',
        D: 'Volcanic eruptions',
      },
      answer: 'B',
      tags: ['阅读理解-细节题', '环境科学', '因果关系'],
      source: 'imported',
      difficulty: 2,
    },
    {
      type: 'vocab',
      stem: 'The teacher tried to _____ the students to participate in the discussion.',
      optionsJson: {
        A: 'encourage',
        B: 'discourage',
        C: 'prevent',
        D: 'forbid',
      },
      answer: 'A',
      tags: ['词汇-同义替换', '动词辨析', '教育场景'],
      source: 'imported',
      difficulty: 1,
    },
    {
      type: 'reading',
      stem: 'What can be inferred about the author\'s attitude towards technology?\n\nPassage: While technology has undoubtedly improved our lives in many ways, we must also recognize its potential drawbacks. The key is finding a balance between embracing innovation and maintaining human connections.',
      optionsJson: {
        A: 'Completely negative',
        B: 'Completely positive',
        C: 'Balanced and cautious',
        D: 'Indifferent',
      },
      answer: 'C',
      tags: ['阅读理解-推断题', '作者态度', '科技话题'],
      source: 'imported',
      difficulty: 4,
    },
    {
      type: 'cloze',
      stem: 'The research findings were _____ with previous studies, suggesting a consistent pattern.',
      optionsJson: {
        A: 'inconsistent',
        B: 'consistent',
        C: 'contradictory',
        D: 'irrelevant',
      },
      answer: 'B',
      tags: ['词汇-语义关系', '学术英语', '形容词辨析'],
      source: 'imported',
      difficulty: 3,
    },
    {
      type: 'vocab',
      stem: 'Despite the _____ weather conditions, the hikers continued their journey.',
      optionsJson: {
        A: 'favorable',
        B: 'adverse',
        C: 'pleasant',
        D: 'mild',
      },
      answer: 'B',
      tags: ['词汇-语义关系', '形容词辨析', '逻辑关系-转折'],
      source: 'imported',
      difficulty: 3,
    },
    {
      type: 'reading',
      stem: 'According to the passage, which of the following is NOT mentioned as a benefit of exercise?\n\nPassage: Regular exercise offers numerous health benefits, including improved cardiovascular health, better mental well-being, and increased muscle strength. It can also help maintain a healthy weight and reduce the risk of chronic diseases.',
      optionsJson: {
        A: 'Improved heart health',
        B: 'Better mental health',
        C: 'Improved vision',
        D: 'Increased muscle strength',
      },
      answer: 'C',
      tags: ['阅读理解-细节题', '否定词题型', '健康话题'],
      source: 'imported',
      difficulty: 2,
    },
    {
      type: 'vocab',
      stem: 'The government implemented new policies to _____ economic growth.',
      optionsJson: {
        A: 'stimulate',
        B: 'inhibit',
        C: 'prevent',
        D: 'reduce',
      },
      answer: 'A',
      tags: ['词汇-同义替换', '动词辨析', '经济话题'],
      source: 'imported',
      difficulty: 3,
    },
    {
      type: 'reading',
      stem: 'What is the main purpose of the passage?\n\nPassage: Learning a second language has numerous cognitive benefits. Studies show that bilingual individuals often perform better on tasks requiring multitasking, problem-solving, and creative thinking. Moreover, language learning can delay the onset of age-related cognitive decline.',
      optionsJson: {
        A: 'To criticize monolingual education',
        B: 'To explain benefits of learning a second language',
        C: 'To compare different languages',
        D: 'To discuss language teaching methods',
      },
      answer: 'B',
      tags: ['阅读理解-主旨题', '文章目的', '语言学习'],
      source: 'imported',
      difficulty: 2,
    },
    {
      type: 'vocab',
      stem: 'The committee reached a _____ decision after hours of debate.',
      optionsJson: {
        A: 'unanimous',
        B: 'divided',
        C: 'partial',
        D: 'temporary',
      },
      answer: 'A',
      tags: ['词汇-形容词', '决策场景', '一致性概念'],
      source: 'imported',
      difficulty: 4,
    },
  ];

  for (const itemData of items) {
    await prisma.item.create({
      data: itemData,
    });
  }

  console.log(`成功导入 ${items.length} 道题目`);
  console.log('种子数据导入完成！');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });