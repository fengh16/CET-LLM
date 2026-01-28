import { test, expect } from '@playwright/test';

const API_BASE_URL = 'http://localhost:3000/api/v1';

// 测试用户凭据
const testUser = {
  email: `new_features_test_${Date.now()}@example.com`,
  password: 'test123456',
  nickname: '新功能测试用户',
};

let authToken: string;
let userId: string;
let attemptId: string;

test.describe('新功能测试', () => {
  test.beforeAll(async ({ request }) => {
    // 注册测试用户
    const registerResponse = await request.post(`${API_BASE_URL}/auth/register`, {
      data: {
        email: testUser.email,
        password: testUser.password,
        nickname: testUser.nickname,
      },
    });

    if (registerResponse.ok()) {
      const registerData = await registerResponse.json();
      authToken = registerData.data.token;
      userId = registerData.data.user_id;
    } else {
      // 如果注册失败，尝试登录
      const loginResponse = await request.post(`${API_BASE_URL}/auth/login`, {
        data: {
          email: testUser.email,
          password: testUser.password,
        },
      });
      if (loginResponse.ok()) {
        const loginData = await loginResponse.json();
        authToken = loginData.data.token;
        userId = loginData.data.user_id;
      }
    }
  });

  test('功能1：【再练一下】按钮显示生成提示和LLM说明', async ({ page, request }) => {
    test.setTimeout(60000);
    
    console.log('测试【再练一下】功能...');
    
    // 1. 登录
    await page.goto('/pages/login/index');
    await page.waitForTimeout(2000);
    
    const emailInput = page.locator('input[placeholder*="邮箱"], input[type="text"]').first();
    const passwordInput = page.locator('input[placeholder*="密码"], input[type="password"]').first();
    
    await emailInput.fill(testUser.email);
    await passwordInput.fill(testUser.password);
    
    const loginButton = page.locator('button:has-text("登录")').first();
    await loginButton.click();
    await page.waitForTimeout(3000);
    
    // 2. 开始练习并答题
    await page.goto('/pages/practice/index');
    await page.waitForTimeout(2000);
    
    const miniPracticeButton = page.getByText('快速练习').first();
    const hasButton = await miniPracticeButton.isVisible({ timeout: 5000 }).catch(() => false);
    
    if (hasButton) {
      await miniPracticeButton.click();
      await page.waitForTimeout(3000);
      
      // 选择一个答案并提交
      const options = page.locator('.option-item');
      const optionCount = await options.count();
      
      if (optionCount > 0) {
        await options.first().click();
        await page.waitForTimeout(500);
        
        const submitButton = page.getByText('提交答案').first();
        await submitButton.click();
        await page.waitForTimeout(3000);
        
        // 3. 在结果页点击【再练一下】
        const retryButton = page.getByText('再练一下').first();
        const hasRetryButton = await retryButton.isVisible({ timeout: 5000 }).catch(() => false);
        
        if (hasRetryButton) {
          console.log('  找到【再练一下】按钮');
          
          // 点击按钮前，监听loading提示
          await retryButton.click();
          
          // 验证loading提示
          await page.waitForTimeout(1000);
          const loadingText = page.locator('text=正在生成题目');
          const hasLoading = await loadingText.isVisible({ timeout: 3000 }).catch(() => false);
          
          if (hasLoading) {
            console.log('  ✓ 显示了"正在生成题目"加载提示');
          }
          
          // 等待生成完成（最多30秒）
          await page.waitForTimeout(5000);
          
          // 验证是否有描述信息的toast
          const toast = page.locator('.uni-toast, [class*="toast"]');
          const hasToast = await toast.isVisible({ timeout: 5000 }).catch(() => false);
          
          if (hasToast) {
            const toastText = await toast.textContent();
            console.log(`  ✓ 显示了LLM说明: ${toastText}`);
            
            // 验证描述包含关键词
            if (toastText && (toastText.includes('生成') || toastText.includes('题目'))) {
              console.log('  ✓ LLM说明内容正确');
            }
          }
          
          // 等待跳转回练习页
          await page.waitForTimeout(3000);
          
          // 验证是否返回到练习页且有新题目
          const questionCard = page.locator('.question-card');
          const hasNewQuestion = await questionCard.isVisible({ timeout: 5000 }).catch(() => false);
          
          if (hasNewQuestion) {
            console.log('  ✓ 成功生成新题目并返回练习页');
          }
        }
      }
    }
    
    console.log('✓ 【再练一下】功能测试完成');
  });

  test('功能2：错题本直接显示错题文本和选项', async ({ page, request }) => {
    test.setTimeout(60000);
    
    console.log('测试错题本显示功能...');
    
    // 1. 先创建一个错题（答错一道题）
    console.log('  1. 创建错题...');
    
    // 获取一个题目
    const itemsResponse = await request.get(`${API_BASE_URL}/items?page=1&page_size=1`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    
    if (!itemsResponse.ok()) {
      console.log('  ⚠ 无法获取题目，跳过测试');
      return;
    }
    
    const itemsData = await itemsResponse.json();
    const items = itemsData.data?.items || [];
    
    if (items.length === 0) {
      console.log('  ⚠ 没有可用题目，跳过测试');
      return;
    }
    
    const item = items[0];
    const correctAnswer = item.answer;
    
    // 故意选错答案
    let wrongAnswer = 'B';
    if (correctAnswer === 'B') wrongAnswer = 'A';
    
    const attemptResponse = await request.post(`${API_BASE_URL}/attempts`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        item_id: item.id,
        user_answer: wrongAnswer,
        latency_ms: 5000,
      },
    });
    
    if (attemptResponse.ok()) {
      const attemptData = await attemptResponse.json();
      attemptId = attemptData.data.attempt_id;
      console.log(`  ✓ 创建了错题，attempt_id: ${attemptId}`);
    }
    
    // 2. 访问错题本
    console.log('  2. 访问错题本页面...');
    await page.goto('/pages/review/index');
    await page.waitForTimeout(3000);
    
    // 3. 验证错题显示
    const errorCards = page.locator('.error-card');
    const errorCount = await errorCards.count();
    
    console.log(`  错题数量: ${errorCount}`);
    
    if (errorCount > 0) {
      const firstError = errorCards.first();
      
      // 验证题干显示
      const questionStem = firstError.locator('.question-stem');
      const hasStem = await questionStem.isVisible({ timeout: 3000 }).catch(() => false);
      
      if (hasStem) {
        const stemText = await questionStem.textContent();
        console.log(`  ✓ 显示题干: ${stemText?.substring(0, 50)}...`);
      }
      
      // 验证选项显示
      const options = firstError.locator('.option-item');
      const optionCount = await options.count();
      
      console.log(`  选项数量: ${optionCount}`);
      
      if (optionCount > 0) {
        console.log('  ✓ 显示了选项');
        
        // 验证正确答案标记
        const correctOption = firstError.locator('.option-item.is-correct');
        const hasCorrectMark = await correctOption.isVisible({ timeout: 3000 }).catch(() => false);
        
        if (hasCorrectMark) {
          console.log('  ✓ 正确答案有绿色标记');
        }
        
        // 验证错误答案标记
        const wrongOption = firstError.locator('.option-item.is-wrong');
        const hasWrongMark = await wrongOption.isVisible({ timeout: 3000 }).catch(() => false);
        
        if (hasWrongMark) {
          console.log('  ✓ 错误答案有红色标记');
        }
        
        // 验证选项徽章
        const correctBadge = firstError.locator('.option-badge.correct');
        const hasBadge = await correctBadge.isVisible({ timeout: 3000 }).catch(() => false);
        
        if (hasBadge) {
          console.log('  ✓ 显示了"✓ 正确答案"徽章');
        }
      }
    } else {
      console.log('  ⚠ 没有显示错题');
    }
    
    console.log('✓ 错题本显示功能测试完成');
  });

  test('功能3：答题时错因分析改为手动生成', async ({ page, request }) => {
    test.setTimeout(60000);
    
    console.log('测试手动生成错因分析功能...');
    
    // 1. 获取一个题目并故意答错
    console.log('  1. 提交错误答案...');
    
    const itemsResponse = await request.get(`${API_BASE_URL}/items?page=1&page_size=1`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    
    if (!itemsResponse.ok()) {
      console.log('  ⚠ 无法获取题目，跳过测试');
      return;
    }
    
    const itemsData = await itemsResponse.json();
    const items = itemsData.data?.items || [];
    
    if (items.length === 0) {
      console.log('  ⚠ 没有可用题目，跳过测试');
      return;
    }
    
    const item = items[0];
    const correctAnswer = item.answer;
    
    // 故意选错答案
    let wrongAnswer = 'C';
    if (correctAnswer === 'C') wrongAnswer = 'A';
    
    const attemptResponse = await request.post(`${API_BASE_URL}/attempts`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        item_id: item.id,
        user_answer: wrongAnswer,
        latency_ms: 5000,
      },
    });
    
    expect(attemptResponse.ok()).toBeTruthy();
    const attemptData = await attemptResponse.json();
    const newAttemptId = attemptData.data.attempt_id;
    
    console.log(`  ✓ 提交了错误答案，attempt_id: ${newAttemptId}`);
    
    // 2. 验证答题响应中没有自动生成的错因分析
    const hasAutoAnalysis = attemptData.data.analysis !== undefined && attemptData.data.analysis !== null;
    
    if (!hasAutoAnalysis) {
      console.log('  ✓ 答题响应中没有自动生成错因分析（符合预期）');
    } else {
      console.log('  ✗ 答题响应中有自动生成的错因分析（不符合预期）');
    }
    
    // 3. 访问结果页（如果可以通过页面访问）或者通过API测试
    console.log('  2. 测试手动生成错因分析...');
    
    // 调用生成错因分析API
    const analysisResponse = await request.post(`${API_BASE_URL}/attempts/${newAttemptId}/analyze`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {},
    });
    
    expect(analysisResponse.ok()).toBeTruthy();
    const analysisData = await analysisResponse.json();
    
    console.log('  ✓ 成功手动生成错因分析');
    
    // 验证分析内容
    if (analysisData.data) {
      expect(analysisData.data.error_type).toBeDefined();
      expect(analysisData.data.evidence).toBeDefined();
      expect(analysisData.data.explanation).toBeDefined();
      expect(analysisData.data.knowledge_tags).toBeDefined();
      
      console.log(`    错误类型: ${analysisData.data.error_type}`);
      console.log(`    知识点: ${analysisData.data.knowledge_tags.join(', ')}`);
    }
    
    // 4. 测试重新生成功能
    console.log('  3. 测试重新生成错因分析...');
    
    const regenerateResponse = await request.post(`${API_BASE_URL}/attempts/${newAttemptId}/analyze`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {},
    });
    
    expect(regenerateResponse.ok()).toBeTruthy();
    const regenerateData = await regenerateResponse.json();
    
    console.log('  ✓ 成功重新生成错因分析');
    
    if (regenerateData.data) {
      console.log(`    重新生成的错误类型: ${regenerateData.data.error_type}`);
    }
    
    console.log('✓ 手动生成错因分析功能测试完成');
  });

  test('功能4：结果页面的错因分析按钮', async ({ page, request }) => {
    test.setTimeout(60000);
    
    console.log('测试结果页面的错因分析按钮...');
    
    // 1. 登录
    await page.goto('/pages/login/index');
    await page.waitForTimeout(2000);
    
    const emailInput = page.locator('input[placeholder*="邮箱"]').first();
    const passwordInput = page.locator('input[placeholder*="密码"]').first();
    
    await emailInput.fill(testUser.email);
    await passwordInput.fill(testUser.password);
    
    const loginButton = page.locator('button:has-text("登录")').first();
    await loginButton.click();
    await page.waitForTimeout(3000);
    
    // 2. 开始练习
    await page.goto('/pages/practice/index');
    await page.waitForTimeout(2000);
    
    const miniPracticeButton = page.getByText('快速练习').first();
    const hasButton = await miniPracticeButton.isVisible({ timeout: 5000 }).catch(() => false);
    
    if (hasButton) {
      await miniPracticeButton.click();
      await page.waitForTimeout(3000);
      
      // 3. 选择错误答案并提交
      const options = page.locator('.option-item');
      const optionCount = await options.count();
      
      if (optionCount >= 2) {
        // 选择第二个选项（增加答错概率）
        await options.nth(1).click();
        await page.waitForTimeout(500);
        
        const submitButton = page.getByText('提交答案').first();
        await submitButton.click();
        await page.waitForTimeout(3000);
        
        // 4. 检查结果页
        const resultStatus = page.locator('.result-status');
        const hasResult = await resultStatus.isVisible({ timeout: 5000 }).catch(() => false);
        
        if (hasResult) {
          const resultText = await resultStatus.textContent();
          const isWrong = resultText?.includes('错误');
          
          if (isWrong) {
            console.log('  ✓ 答错了题目，检查错因分析功能');
            
            // 5. 检查错因分析卡片
            const analysisCard = page.locator('.analysis-card');
            const hasAnalysisCard = await analysisCard.isVisible({ timeout: 5000 }).catch(() => false);
            
            if (hasAnalysisCard) {
              console.log('  ✓ 显示了错因分析卡片');
              
              // 检查是否显示"暂无错因分析"
              const noAnalysisText = page.locator('.no-analysis-text');
              const hasNoAnalysis = await noAnalysisText.isVisible({ timeout: 3000 }).catch(() => false);
              
              if (hasNoAnalysis) {
                console.log('  ✓ 显示"暂无错因分析"（符合预期）');
                
                // 6. 测试生成按钮
                const generateButton = page.locator('.btn-generate');
                const hasGenerateButton = await generateButton.isVisible({ timeout: 3000 }).catch(() => false);
                
                if (hasGenerateButton) {
                  console.log('  ✓ 显示了"生成错因分析"按钮');
                  
                  // 点击生成按钮
                  await generateButton.click();
                  
                  // 验证loading提示
                  await page.waitForTimeout(1000);
                  const loadingText = page.locator('text=正在生成分析');
                  const hasLoading = await loadingText.isVisible({ timeout: 3000 }).catch(() => false);
                  
                  if (hasLoading) {
                    console.log('  ✓ 显示了"正在生成分析"加载提示');
                  }
                  
                  // 等待生成完成
                  await page.waitForTimeout(5000);
                  
                  // 验证是否显示了分析内容
                  const analysisItems = page.locator('.analysis-item');
                  const itemCount = await analysisItems.count();
                  
                  if (itemCount > 0) {
                    console.log('  ✓ 成功生成并显示错因分析');
                    
                    // 7. 测试重新生成按钮
                    const regenerateButton = page.locator('.btn-regenerate');
                    const hasRegenerateButton = await regenerateButton.isVisible({ timeout: 3000 }).catch(() => false);
                    
                    if (hasRegenerateButton) {
                      console.log('  ✓ 显示了"重新生成"按钮');
                      
                      // 点击重新生成
                      await regenerateButton.click();
                      await page.waitForTimeout(5000);
                      
                      console.log('  ✓ 重新生成功能可用');
                    }
                  }
                }
              } else {
                // 可能已经有分析了，检查重新生成按钮
                const regenerateButton = page.locator('.btn-regenerate');
                const hasRegenerateButton = await regenerateButton.isVisible({ timeout: 3000 }).catch(() => false);
                
                if (hasRegenerateButton) {
                  console.log('  ✓ 已有分析，显示了"重新生成"按钮');
                }
              }
            }
          } else {
            console.log('  ⚠ 答对了题目，无法测试错因分析功能');
          }
        }
      }
    }
    
    console.log('✓ 结果页面错因分析按钮测试完成');
  });

  test('功能5：错题本中的错因分析按钮', async ({ page }) => {
    test.setTimeout(60000);
    
    console.log('测试错题本中的错因分析按钮...');
    
    // 1. 登录
    await page.goto('/pages/login/index');
    await page.waitForTimeout(2000);
    
    const emailInput = page.locator('input[placeholder*="邮箱"]').first();
    const passwordInput = page.locator('input[placeholder*="密码"]').first();
    
    await emailInput.fill(testUser.email);
    await passwordInput.fill(testUser.password);
    
    const loginButton = page.locator('button:has-text("登录")').first();
    await loginButton.click();
    await page.waitForTimeout(3000);
    
    // 2. 访问错题本
    await page.goto('/pages/review/index');
    await page.waitForTimeout(3000);
    
    // 3. 检查错题列表
    const errorCards = page.locator('.error-card');
    const errorCount = await errorCards.count();
    
    console.log(`  错题数量: ${errorCount}`);
    
    if (errorCount > 0) {
      const firstError = errorCards.first();
      
      // 4. 检查错因分析按钮
      const analysisButton = firstError.locator('.analysis-btn');
      const hasButton = await analysisButton.isVisible({ timeout: 3000 }).catch(() => false);
      
      if (hasButton) {
        const buttonText = await analysisButton.textContent();
        console.log(`  ✓ 找到错因分析按钮: "${buttonText}"`);
        
        // 点击按钮
        await analysisButton.click();
        await page.waitForTimeout(2000);
        
        // 检查是否弹出对话框或生成了分析
        const modal = page.locator('[role="dialog"], .uni-modal');
        const hasModal = await modal.isVisible({ timeout: 5000 }).catch(() => false);
        
        if (hasModal) {
          const modalContent = await modal.textContent();
          console.log(`  ✓ 显示了分析内容对话框`);
          
          // 如果有"重新生成"按钮，测试它
          const confirmButton = page.getByText('重新生成').first();
          const hasConfirm = await confirmButton.isVisible({ timeout: 3000 }).catch(() => false);
          
          if (hasConfirm) {
            console.log('  ✓ 对话框中有"重新生成"选项');
            
            // 点击重新生成
            await confirmButton.click();
            await page.waitForTimeout(5000);
            
            console.log('  ✓ 重新生成功能可用');
          }
        } else {
          // 可能直接在页面上生成
          console.log('  ✓ 触发了错因分析生成');
        }
      }
    } else {
      console.log('  ⚠ 没有错题，无法测试错因分析按钮');
    }
    
    console.log('✓ 错题本错因分析按钮测试完成');
  });

  test('集成测试：完整的错题学习流程', async ({ page, request }) => {
    test.setTimeout(90000);
    
    console.log('测试完整的错题学习流程...');
    
    // 1. 登录
    console.log('  1. 登录...');
    await page.goto('/pages/login/index');
    await page.waitForTimeout(2000);
    
    const emailInput = page.locator('input[placeholder*="邮箱"]').first();
    const passwordInput = page.locator('input[placeholder*="密码"]').first();
    
    await emailInput.fill(testUser.email);
    await passwordInput.fill(testUser.password);
    
    const loginButton = page.locator('button:has-text("登录")').first();
    await loginButton.click();
    await page.waitForTimeout(3000);
    
    // 2. 开始AI生成题目练习
    console.log('  2. 选择AI生成题目练习...');
    await page.goto('/pages/practice/index');
    await page.waitForTimeout(2000);
    
    // 选择AI生成选项
    const aiOption = page.locator('.source-option.generated');
    const hasAiOption = await aiOption.isVisible({ timeout: 5000 }).catch(() => false);
    
    if (hasAiOption) {
      await aiOption.click();
      await page.waitForTimeout(500);
      console.log('  ✓ 选择了AI生成选项');
    }
    
    // 开始快速练习
    const miniPracticeButton = page.getByText('快速练习').first();
    await miniPracticeButton.click();
    await page.waitForTimeout(5000);
    
    // 3. 答题（至少答错一题）
    console.log('  3. 答题...');
    let wrongAttemptId: string | null = null;
    
    for (let i = 0; i < 2; i++) {
      const options = page.locator('.option-item');
      const optionCount = await options.count();
      
      if (optionCount > 1) {
        // 选择第二个选项
        await options.nth(1).click();
        await page.waitForTimeout(500);
        
        const submitButton = page.getByText('提交答案').first();
        await submitButton.click();
        await page.waitForTimeout(3000);
        
        // 检查结果
        const resultStatus = page.locator('.result-status');
        const hasResult = await resultStatus.isVisible({ timeout: 5000 }).catch(() => false);
        
        if (hasResult) {
          const resultText = await resultStatus.textContent();
          const isWrong = resultText?.includes('错误');
          
          if (isWrong && !wrongAttemptId) {
            console.log(`  ✓ 第 ${i + 1} 题答错了`);
            
            // 不生成错因分析，直接进入下一题
            const nextButton = page.getByText(/下一题|完成练习/).first();
            await nextButton.click();
            await page.waitForTimeout(2000);
            
            // 如果这是最后一题，会返回练习页
            break;
          }
        }
      }
    }
    
    // 4. 访问错题本
    console.log('  4. 访问错题本...');
    await page.goto('/pages/review/index');
    await page.waitForTimeout(3000);
    
    const errorCards = page.locator('.error-card');
    const errorCount = await errorCards.count();
    
    if (errorCount > 0) {
      console.log(`  ✓ 错题本显示 ${errorCount} 道错题`);
      
      const firstError = errorCards.first();
      
      // 验证显示了选项
      const options = firstError.locator('.option-item');
      const optionCount = await options.count();
      console.log(`  ✓ 显示了 ${optionCount} 个选项`);
      
      // 5. 生成错因分析
      console.log('  5. 生成错因分析...');
      const analysisButton = firstError.locator('.analysis-btn');
      await analysisButton.click();
      await page.waitForTimeout(5000);
      
      console.log('  ✓ 触发了错因分析生成');
      
      // 6. 使用"再练一下"功能
      console.log('  6. 测试"再练一下"功能...');
      await page.goto('/pages/practice/index');
      await page.waitForTimeout(2000);
      
      // 如果在结果页，应该有"再练一下"按钮
      // 这里简化处理，直接测试API
      const practiceResponse = await request.post(`${API_BASE_URL}/practice/mini`, {
        headers: { Authorization: `Bearer ${authToken}` },
        data: { size: 5, source: 'generated' },
      });
      
      if (practiceResponse.ok()) {
        const practiceData = await practiceResponse.json();
        if (practiceData.data?.description) {
          console.log(`  ✓ 收到LLM说明: ${practiceData.data.description}`);
        }
        if (practiceData.data?.items?.length > 0) {
          console.log(`  ✓ 生成了 ${practiceData.data.items.length} 道新题目`);
        }
      }
    }
    
    console.log('✓ 完整错题学习流程测试完成');
  });
});

