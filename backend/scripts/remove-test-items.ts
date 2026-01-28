import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function removeTestItems() {
  console.log('开始清理测试题目...\n');

  // 删除特定ID的测试题目
  const testItemIds = [
    'cmhhc4qz300047mh920n3w6e4',
    'cmhhcsjmt002q7mh94nz7u3t3'
  ];

  console.log('将要删除以下测试题目:');
  for (const id of testItemIds) {
    const item = await prisma.item.findUnique({
      where: { id }
    });
    if (item) {
      console.log(`  - ID: ${id}, 题干: "${item.stem.substring(0, 50)}..."`);
    }
  }

  console.log('\n确认删除中...');

  // 删除这些题目（会级联删除相关的 attempts 和 embeddings）
  const result = await prisma.item.deleteMany({
    where: {
      id: {
        in: testItemIds
      }
    }
  });

  console.log(`\n✅ 成功删除 ${result.count} 道测试题目`);

  // 查询剩余题目数量
  const remainingCount = await prisma.item.count();
  console.log(`📊 当前题库剩余题目数: ${remainingCount}`);
}

async function main() {
  try {
    await removeTestItems();
  } catch (error) {
    console.error('❌ 执行失败:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();

