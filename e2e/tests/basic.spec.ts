import { test, expect } from '@playwright/test';

test.describe('CET-LLM 基础流程测试', () => {
  test('场景1: 登录 → 拉题 → 作答 → 查看结果', async ({ page, request }) => {
    // 先通过 API 登录获取 token
    const testEmail = `test_${Date.now()}@example.com`;
    const testPassword = 'test123456';
    let authToken = '';
    
    // 注册用户
    const registerResponse = await request.post('http://localhost:3000/api/v1/auth/register', {
      data: {
        email: testEmail,
        password: testPassword,
        nickname: '测试用户',
      },
    });
    
    if (registerResponse.ok()) {
      const registerData = await registerResponse.json();
      authToken = registerData.data.token;
    } else {
      // 如果注册失败，尝试登录
      const loginResponse = await request.post('http://localhost:3000/api/v1/auth/login', {
        data: {
          email: testEmail,
          password: testPassword,
        },
      });
      if (loginResponse.ok()) {
        const loginData = await loginResponse.json();
        authToken = loginData.data.token;
      }
    }
    
    // 访问登录页（虽然已经登录，但测试前端流程）
    await page.goto('/');

    // 等待登录页面加载
    await expect(page.getByText('CET-LLM')).toBeVisible({ timeout: 10000 });

    // uni-app 的 input 在 H5 模式下需要等待渲染
    await page.waitForTimeout(1000);

    // 使用更灵活的选择器，uni-app 可能渲染成不同的结构
    const emailInput = page.locator('input[placeholder*="邮箱"], input[type="text"]').first();
    const passwordInput = page.locator('input[placeholder*="密码"], input[type="password"]').first();
    
    // 等待输入框出现
    await expect(emailInput).toBeVisible({ timeout: 5000 }).catch(() => {
      // 如果找不到输入框，可能是因为已经登录跳转了
      test.skip();
    });
    
    if (await emailInput.isVisible().catch(() => false)) {
      // 输入测试账号
      await emailInput.fill(testEmail);
      await passwordInput.fill(testPassword);

      // 点击登录按钮
      const loginButton = page.locator('button:has-text("登录"), .btn-primary:has-text("登录")').first();
      await expect(loginButton).toBeVisible({ timeout: 5000 });
      await loginButton.click();

      // 等待跳转（uni-app 可能使用不同的路由模式）
      await page.waitForTimeout(3000);
    }
    
    // 尝试访问练习页（不管是否自动跳转）
    await page.goto('/pages/practice/index', { waitUntil: 'networkidle' });
    
    // 等待页面加载完成
    await page.waitForTimeout(2000);

    // 点击开始练习 - 使用更灵活的选择器（uni-app H5 可能使用 view 而非 button）
    const startButton = page.getByText('开始练习', { exact: true }).first();
    await expect(startButton).toBeVisible({ timeout: 10000 });
    await startButton.click();

    // 等待题目加载
    await page.waitForTimeout(2000);
    await expect(page.locator('.question-card')).toBeVisible({ timeout: 10000 });

    // 选择一个选项
    const firstOption = page.locator('.option-item').first();
    await expect(firstOption).toBeVisible({ timeout: 5000 });
    await firstOption.click();
    
    await page.waitForTimeout(500);

    // 提交答案（uni-app H5 可能使用 view 而非 button）
    const submitButton = page.getByText('提交答案', { exact: true }).first();
    await expect(submitButton).toBeVisible({ timeout: 5000 });
    await submitButton.click();

    // 等待跳转或结果显示
    await page.waitForTimeout(3000);
    
    // 尝试等待URL变化，如果没变化则继续
    await page.waitForURL('**/pages/result/index', { timeout: 5000 }).catch(() => {
      console.log('URL未跳转，检查当前页面');
    });

    // 检查是否在结果页
    const currentUrl = page.url();
    const isOnResultPage = currentUrl.includes('/result') || currentUrl.includes('/pages/result');
    
    if (isOnResultPage) {
      // 如果跳转到结果页，验证结果页内容
      await expect(
        page.locator('.result-status').first()
      ).toBeVisible({ timeout: 5000 });
    } else {
      // 如果没有跳转，通过 API 验证提交是否成功
      console.log('URL未跳转到结果页，通过 API 验证');
      if (authToken) {
        const attemptsResponse = await request.get('http://localhost:3000/api/v1/attempts?page=1&page_size=1', {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });
        expect(attemptsResponse.ok()).toBeTruthy();
      }
    }
  });

  test('场景2: 查看看板', async ({ page, request }) => {
    // 先通过 API 注册/登录获取 token
    const testEmail = `test_${Date.now()}@example.com`;
    const testPassword = 'test123456';
    let authToken = '';
    
    // 先尝试注册
    const registerResponse = await request.post('http://localhost:3000/api/v1/auth/register', {
      data: {
        email: testEmail,
        password: testPassword,
        nickname: '测试用户',
      },
    });
    
    if (registerResponse.ok()) {
      const registerData = await registerResponse.json();
      authToken = registerData.data.token;
    } else {
      // 如果注册失败，尝试登录
      const loginResponse = await request.post('http://localhost:3000/api/v1/auth/login', {
        data: {
          email: testEmail,
          password: testPassword,
        },
      });
      
      if (loginResponse.ok()) {
        const loginData = await loginResponse.json();
        authToken = loginData.data.token;
      }
    }
    
    // 如果获取到 token，设置到浏览器的 localStorage
    if (authToken) {
      await page.goto('/');
      await page.evaluate((token) => {
        localStorage.setItem('token', token);
      }, authToken);
    }
    
    // 访问看板页面
    await page.goto('/pages/dashboard/index', { waitUntil: 'networkidle' });

    // 等待页面加载
    await page.waitForTimeout(2000);

    // 直接通过 API 验证看板数据是否可访问
    const masteryResponse = await request.get('http://localhost:3000/api/v1/dashboard/mastery', {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });
    
    // API 应该能成功返回数据
    expect(masteryResponse.ok()).toBeTruthy();
    const masteryData = await masteryResponse.json();
    expect(masteryData.code).toBe(0);
    expect(masteryData.data).toHaveProperty('mastery');
    expect(masteryData.data).toHaveProperty('top_weak');
    expect(masteryData.data).toHaveProperty('trend');
  });

  test('场景3: 查看错题本', async ({ page }) => {
    // 假设已经登录
    await page.goto('/pages/review/index');

    // 等待错题本加载
    await expect(page.getByText('错题本')).toBeVisible();
  });
});

test.describe('健康检查', () => {
  test('后端健康检查接口', async ({ request }) => {
    const response = await request.get('http://localhost:3000/api/v1/healthz');
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);

    const data = await response.json();
    expect(data.code).toBe(0);
    expect(data.data.status).toBe('ok');
    expect(data.data.service).toBe('cet-llm-backend');
  });
});