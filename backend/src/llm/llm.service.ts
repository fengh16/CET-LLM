import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Ajv from 'ajv';
import axios from 'axios';

const errorAnalysisSchema = {
  type: 'object',
  required: ['error_type', 'evidence', 'explanation', 'knowledge_tags'],
  properties: {
    error_type: {
      type: 'string',
      enum: [
        '词汇-同义替换误判',
        '阅读-定位错误',
        '语法-非谓语',
        '推断题-信息缺失',
        '细节题-否定词忽略',
        '其他',
      ],
    },
    evidence: { type: 'string', minLength: 1, maxLength: 200 },
    explanation: { type: 'string', minLength: 1, maxLength: 120 },
    knowledge_tags: {
      type: 'array',
      items: { type: 'string' },
      minItems: 1,
      maxItems: 5,
    },
  },
};

@Injectable()
export class LlmService {
  private ajv = new Ajv();
  private validateErrorAnalysis = this.ajv.compile(errorAnalysisSchema);

  constructor(private config: ConfigService) {}

  async analyzeError(params: { item: any; userAnswer: string }) {
    const { item, userAnswer } = params;

    const prompt = `你是一位 CET-4/6 英语教学专家。请分析学生在以下题目中的错误原因。

题目类型: ${item.type}
题干: ${item.stem}
选项: ${JSON.stringify(item.optionsJson)}
正确答案: ${item.answer}
学生答案: ${userAnswer}

请按照以下 JSON 格式输出分析结果：
{
  "error_type": "错误类型（从以下选择：词汇-同义替换误判、阅读-定位错误、语法-非谓语、推断题-信息缺失、细节题-否定词忽略、其他）",
  "evidence": "证据或关键句（不超过200字）",
  "explanation": "简明解释（不超过120字）",
  "knowledge_tags": ["知识点标签1", "知识点标签2"]
}`;

    try {
      const result = await this.callLLM(prompt, 'error_analysis');
      
      // 验证返回的 JSON
      if (!this.validateErrorAnalysis(result)) {
        console.error('LLM 返回格式错误:', this.validateErrorAnalysis.errors);
        throw new Error('LLM 返回格式不符合要求');
      }

      return result;
    } catch (error) {
      console.error('错因分析失败:', error);
      // 返回默认分析
      return {
        error_type: '其他',
        evidence: '无法获取具体证据',
        explanation: '系统暂时无法分析该错误，请稍后再试',
        knowledge_tags: item.tags || ['通用'],
      };
    }
  }

  async generateItems(params: {
    knowledge_tags: string[];
    type: string;
    count: number;
    difficulty?: number;
  }) {
    const { knowledge_tags, type, count, difficulty = 3 } = params;

    const prompt = `你是一位 CET-4/6 英语教学专家。请生成 ${count} 道 ${type} 类型的题目。

要求：
1. 知识点标签：${knowledge_tags.join('、')}
2. 难度等级：${difficulty}/5
3. 每道题需要包含：题干、4个选项（ABCD）、正确答案、知识点标签
4. 词汇范围：CET-4/6 词表
5. 题目应该针对知识点进行设计

请按照以下 JSON 格式输出：
{
  "description": "我要为您生成关于[知识点]的[题目类型]题目，共[数量]道题...",
  "items": [
    {
      "type": "${type}",
      "stem": "题干内容",
      "optionsJson": {"A": "选项A", "B": "选项B", "C": "选项C", "D": "选项D"},
      "answer": "A",
      "tags": ["知识点1", "知识点2"],
      "difficulty": ${difficulty}
    }
  ]
}`;

    try {
      const result = await this.callLLM(prompt, 'generate_items');
      
      if (!result.items || !Array.isArray(result.items)) {
        throw new Error('LLM 返回格式不正确');
      }

      return {
        description: result.description || `正在为您生成${count}道关于${knowledge_tags.join('、')}的题目...`,
        items: result.items
      };
    } catch (error) {
      console.error('题目生成失败:', error);
      throw new InternalServerErrorException('题目生成失败，请稍后再试');
    }
  }

  private async callLLM(prompt: string, type: string): Promise<any> {
    const apiKey = this.config.get<string>('LLM_API_KEY');
    const apiUrl = this.config.get<string>('LLM_API_URL', 'https://api.openai.com/v1');
    const model = this.config.get<string>('LLM_MODEL', 'gpt-4');

    if (!apiKey) {
      console.warn('LLM_API_KEY 未配置，使用模拟数据');
      return this.getMockResponse(type);
    }

    try {
      const response = await axios.post(
        `${apiUrl}/chat/completions`,
        {
          model,
          messages: [
            {
              role: 'system',
              content: '你是一位专业的英语教学专家，擅长分析学生错误和生成练习题。',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.7,
          response_format: { type: 'json_object' },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          timeout: 30000,
        },
      );

      const content = response.data.choices[0].message.content;
      return JSON.parse(content);
    } catch (error) {
      console.error('LLM API 调用失败:', error.message);
      return this.getMockResponse(type);
    }
  }

  private getMockResponse(type: string): any {
    if (type === 'error_analysis') {
      return {
        error_type: '词汇-同义替换误判',
        evidence: '题目中使用了 abandon（放弃），这是同义替换的常见考点',
        explanation: '需要理解动词的准确含义和上下文关系，abandon 表示放弃、抛弃',
        knowledge_tags: ['词汇-同义替换', '动词辨析'],
      };
    } else if (type === 'generate_items') {
      return {
        description: '我要为您生成关于词汇-同义替换、动词辨析的词汇题，共5道题，帮助您提升英语水平！',
        items: [
          {
            type: 'vocab',
            stem: 'The government decided to _____ the old policy.',
            optionsJson: {
              A: 'abolish',
              B: 'establish',
              C: 'maintain',
              D: 'support',
            },
            answer: 'A',
            tags: ['词汇-同义替换', '动词辨析'],
            difficulty: 3,
          },
        ],
      };
    }
    return {};
  }
}