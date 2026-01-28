import { PrismaClient } from '@prisma/client';

/**
 * 修复脚本：修复题目选项避免双答案风险
 * 
 * 任务：
 * 1. 修复题目 25：将 diminish 选项替换为 stabilize，避免双答案
 */

// 题目修复列表
type ItemFix = {
  id: string;
  stem?: string;
  options?: Record<string, string>;
  answer?: string;
  description: string;
};

const itemFixes: ItemFix[] = [
  // 题目 25：reduce 的同义词
  {
    id: 'cmhh6b1ww000475im57u4h5m8',
    options: {
      A: 'cut down',
      B: 'simplify',
      C: 'stabilize',      // 原 diminish，改为 stabilize 避免双答案
      D: 'streamline',
    },
    answer: 'A',
    description: '题目25：将选项C从diminish改为stabilize，避免双答案风险',
  },
];

async function main() {
  const prisma = new PrismaClient();
  
  try {
    console.log('==================================================');
    console.log('开始执行题目修复任务...');
    console.log('==================================================\n');

    // 步骤 1：修复题目选项
    console.log('📋 步骤 1/1：修复题目选项，避免双答案风险\n');
    
    for (const fix of itemFixes) {
      try {
        // 先检查题目是否存在
        const item = await prisma.item.findUnique({
          where: { id: fix.id },
          select: { id: true, stem: true, optionsJson: true },
        });

        if (!item) {
          console.log(`⚠️  题目 ${fix.id} 不存在，跳过`);
          continue;
        }

        // 准备更新数据
        const updateData: any = {};
        if (fix.options) updateData.optionsJson = fix.options;
        if (fix.answer) updateData.answer = fix.answer;

        // 更新题目
        await prisma.item.update({
          where: { id: fix.id },
          data: updateData,
        });

        const stemPreview = item.stem.length > 60 
          ? item.stem.substring(0, 60) + '...' 
          : item.stem;
        console.log(`✅ ${fix.description}`);
        console.log(`   题目ID: ${fix.id}`);
        console.log(`   题干: ${stemPreview}`);
        console.log(`   原选项C: ${(item.optionsJson as any)?.C || 'N/A'} → 新选项C: ${fix.options?.C || 'N/A'}`);
        console.log();
      } catch (error: any) {
        console.error(`❌ 修复题目 ${fix.id} 失败: ${error?.message || error}\n`);
      }
    }

    // 统计最终结果
    console.log('\n==================================================');
    console.log('📊 最终统计');
    console.log('==================================================\n');
    
    const totalItems = await prisma.item.count();
    const itemsByType = await prisma.item.groupBy({
      by: ['type'],
      _count: true,
    });
    const itemsBySource = await prisma.item.groupBy({
      by: ['source'],
      _count: true,
    });

    console.log(`总题目数: ${totalItems}`);
    console.log('\n题目类型分布:');
    itemsByType.forEach(({ type, _count }) => {
      console.log(`  - ${type}: ${_count} 道`);
    });
    
    console.log('\n题目来源分布:');
    itemsBySource.forEach(({ source, _count }) => {
      console.log(`  - ${source}: ${_count} 道`);
    });

    console.log('\n==================================================');
    console.log('✨ 修复任务完成！');
    console.log('==================================================');
    
  } catch (error: any) {
    console.error('\n❌ 执行修复任务时出错:', error?.message || error);
    console.error(error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();