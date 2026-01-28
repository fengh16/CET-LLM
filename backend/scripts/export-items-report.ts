import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';

const prisma = new PrismaClient();

async function exportItemsReport() {
  console.log('开始导出题库详细报告...\n');

  const items = await prisma.item.findMany({
    orderBy: {
      createdAt: 'asc',
    },
  });

  console.log(`总共找到 ${items.length} 道题目\n`);

  let report = '# 题库数据详细报告\n\n';
  report += `生成时间: ${new Date().toLocaleString('zh-CN')}\n\n`;
  report += `总题目数: ${items.length}\n\n`;

  // 按类型统计
  const typeStats: Record<string, number> = {};
  items.forEach(item => {
    typeStats[item.type] = (typeStats[item.type] || 0) + 1;
  });

  report += '## 题目类型统计\n\n';
  Object.entries(typeStats).forEach(([type, count]) => {
    report += `- ${type}: ${count} 道\n`;
  });
  report += '\n---\n\n';

  // 详细题目列表
  report += '## 题目详细列表\n\n';

  items.forEach((item, index) => {
    report += `### ${index + 1}. [${item.type}] ${item.id}\n\n`;
    report += `**题干:**\n\`\`\`\n${item.stem}\n\`\`\`\n\n`;
    
    if (item.optionsJson) {
      report += `**选项:**\n`;
      const options = item.optionsJson as any;
      Object.entries(options).forEach(([key, value]) => {
        report += `- ${key}: ${value}\n`;
      });
      report += '\n';
    }
    
    report += `**答案:** ${item.answer}\n\n`;
    report += `**标签:** ${item.tags.join(', ')}\n\n`;
    report += `**来源:** ${item.source || 'N/A'}\n\n`;
    report += `**难度:** ${item.difficulty}/5\n\n`;
    report += `**创建时间:** ${item.createdAt.toLocaleString('zh-CN')}\n\n`;
    report += '---\n\n';
  });

  // 保存报告
  const reportPath = 'items-report.md';
  fs.writeFileSync(reportPath, report, 'utf-8');
  console.log(`✅ 报告已保存到: ${reportPath}`);

  // 同时输出一个简化的列表
  console.log('\n简化题目列表：\n');
  items.forEach((item, index) => {
    const stemPreview = item.stem.substring(0, 80).replace(/\n/g, ' ');
    console.log(`${index + 1}. [${item.type}] ${item.id}`);
    console.log(`   ${stemPreview}${item.stem.length > 80 ? '...' : ''}`);
  });
}

async function main() {
  try {
    await exportItemsReport();
  } catch (error) {
    console.error('执行失败:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();

