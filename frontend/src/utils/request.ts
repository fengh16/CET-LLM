/**
 * 统一请求封装
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

interface RequestOptions {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: any;
  header?: Record<string, string>;
  needAuth?: boolean;
}

interface ApiResponse<T = any> {
  code: number;
  msg: string;
  data?: T;
}

/**
 * 获取 token
 */
function getToken(): string | null {
  return uni.getStorageSync('token');
}

/**
 * 请求拦截器
 */
function requestInterceptor(options: RequestOptions) {
  const { needAuth = true } = options;

  // 添加 token
  if (needAuth) {
    const token = getToken();
    if (token) {
      options.header = {
        ...options.header,
        Authorization: `Bearer ${token}`,
      };
    }
  }

  // 添加通用 header
  options.header = {
    'Content-Type': 'application/json',
    ...options.header,
  };

  return options;
}

/**
 * 响应拦截器
 */
function responseInterceptor<T>(response: any): ApiResponse<T> {
  const { statusCode, data } = response;

  console.log('API 响应:', { statusCode, data });

  // HTTP 错误（2xx 都算成功）
  if (statusCode < 200 || statusCode >= 300) {
    uni.showToast({
      title: '网络请求失败',
      icon: 'none',
    });
    throw new Error(`HTTP Error: ${statusCode}`);
  }

  // 业务错误
  if (data && data.code !== undefined && data.code !== 0) {
    // 未认证，跳转到登录页
    if (data.code === 1001) {
      uni.removeStorageSync('token');
      uni.reLaunch({
        url: '/pages/login/index',
      });
    } else {
      uni.showToast({
        title: data.msg || '请求失败',
        icon: 'none',
      });
    }
    throw new Error(data.msg || '请求失败');
  }

  // 如果后端返回的格式已经是包装过的，直接返回
  if (data && typeof data === 'object' && 'code' in data) {
    return data as ApiResponse<T>;
  }

  // 如果后端直接返回数据，包装成标准格式
  return {
    code: 0,
    msg: 'success',
    data: data as T,
  };
}

/**
 * 通用请求方法
 */
export function request<T = any>(options: RequestOptions): Promise<ApiResponse<T>> {
  return new Promise((resolve, reject) => {
    const interceptedOptions = requestInterceptor(options);

    uni.request({
      url: BASE_URL + interceptedOptions.url,
      method: interceptedOptions.method || 'GET',
      data: interceptedOptions.data,
      header: interceptedOptions.header,
      success: (res) => {
        try {
          const data = responseInterceptor<T>(res);
          resolve(data);
        } catch (error) {
          reject(error);
        }
      },
      fail: (error) => {
        uni.showToast({
          title: '网络连接失败',
          icon: 'none',
        });
        reject(error);
      },
    });
  });
}

/**
 * GET 请求
 */
export function get<T = any>(url: string, data?: any, needAuth = true): Promise<ApiResponse<T>> {
  // 对于 GET 请求，将参数拼接到 URL 上
  let finalUrl = url;
  if (data && Object.keys(data).length > 0) {
    const queryString = Object.entries(data)
      .filter(([_, value]) => value !== undefined && value !== null)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
      .join('&');
    if (queryString) {
      finalUrl = url.includes('?') ? `${url}&${queryString}` : `${url}?${queryString}`;
    }
  }
  
  return request<T>({
    url: finalUrl,
    method: 'GET',
    needAuth,
  });
}

/**
 * POST 请求
 */
export function post<T = any>(url: string, data?: any, needAuth = true): Promise<ApiResponse<T>> {
  return request<T>({
    url,
    method: 'POST',
    data,
    needAuth,
  });
}

/**
 * PUT 请求
 */
export function put<T = any>(url: string, data?: any, needAuth = true): Promise<ApiResponse<T>> {
  return request<T>({
    url,
    method: 'PUT',
    data,
    needAuth,
  });
}

/**
 * DELETE 请求
 */
export function del<T = any>(url: string, data?: any, needAuth = true): Promise<ApiResponse<T>> {
  return request<T>({
    url,
    method: 'DELETE',
    data,
    needAuth,
  });
}


