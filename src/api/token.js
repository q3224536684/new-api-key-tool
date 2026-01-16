import axios from 'axios';

const normalizeBaseUrl = (baseUrl) => (baseUrl || '').replace(/\/+$/, '');

/**
 * 令牌数据服务 - 负责与远程 API 交互
 * 基于 TOKEN_QUERY_MODULE.md 规范实现
 */
export const TokenService = {
  
  /**
   * 获取订阅信息 (Subscription)
   * @param {string} apiKey 
   * @param {string} baseUrl 
   */
  async getSubscription(apiKey, baseUrl) {
    const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
    const authHeader = { Authorization: `Bearer ${apiKey}` };
    return axios.get(`${normalizedBaseUrl}/v1/dashboard/billing/subscription`, { headers: authHeader });
  },

  /**
   * 获取使用量统计 (Usage)
   * @param {string} apiKey 
   * @param {string} baseUrl 
   */
  async getUsage(apiKey, baseUrl, options = {}) {
    const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
    const authHeader = { Authorization: `Bearer ${apiKey}` };
    
    const { days = 100, startDate, endDate } = options || {};
    const now = new Date();

    const normalizedEnd = endDate
      ? (endDate instanceof Date ? endDate : new Date(endDate))
      : now;

    const normalizedStart = startDate
      ? (startDate instanceof Date ? startDate : new Date(startDate))
      : new Date(normalizedEnd.getTime() - days * 24 * 3600 * 1000);

    const dateRange = {
      start_date: normalizedStart.toISOString().split('T')[0],
      end_date: normalizedEnd.toISOString().split('T')[0]
    };

    return axios.get(`${normalizedBaseUrl}/v1/dashboard/billing/usage`, { 
      headers: authHeader,
      params: dateRange 
    });
  },

  /**
   * 获取调用日志详情 (Token Logs)
   * @param {string} apiKey 
   * @param {string} baseUrl 
   */
  async getLogs(apiKey, baseUrl) {
    const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
    return axios.get(`${normalizedBaseUrl}/api/log/token`, { 
      params: { key: apiKey } 
    });
  },

  /**
   * 并行获取所有核心数据
   * @param {string} apiKey - 目标令牌
   * @param {string} baseUrl - API 基础地址
   * @param {Object} options
   * @returns {Promise<Object>} 聚合后的数据对象
   */
  async getAllData(apiKey, baseUrl, options = {}) {
    const normalizedBaseUrl = normalizeBaseUrl(baseUrl);
    const {
      includeSubscription = true,
      includeUsage = true,
      includeLogs = false,
      usageDays = 100,
      usageStartDate,
      usageEndDate
    } = options || {};

    // 并行发起请求
    try {
      const [subRes, usageRes, logRes] = await Promise.allSettled([
        includeSubscription ? this.getSubscription(apiKey, normalizedBaseUrl) : Promise.resolve(null),
        includeUsage
          ? this.getUsage(apiKey, normalizedBaseUrl, {
              days: usageDays,
              startDate: usageStartDate,
              endDate: usageEndDate
            })
          : Promise.resolve(null),
        includeLogs ? this.getLogs(apiKey, normalizedBaseUrl) : Promise.resolve(null)
      ]);

      // 4. 数据聚合与归一化处理
      const isValid =
        (includeSubscription && subRes.status === 'fulfilled') ||
        (!includeSubscription && includeUsage && usageRes.status === 'fulfilled') ||
        (!includeSubscription && !includeUsage && includeLogs && logRes.status === 'fulfilled');

      const isUnauthorized =
        (includeSubscription && subRes.status === 'rejected' && subRes.reason?.response?.status === 401) ||
        (includeUsage && usageRes.status === 'rejected' && usageRes.reason?.response?.status === 401) ||
        (includeLogs && logRes.status === 'rejected' && logRes.reason?.response?.status === 401);

      return {
        // 解析余额 (Hard Limit)
        balance: includeSubscription && subRes.status === 'fulfilled'
          ? subRes.value.data?.hard_limit_usd
          : 0,
          
        // 解析已用额度 (转换单位：分 -> 元)
        usage: includeUsage && usageRes.status === 'fulfilled'
          ? (usageRes.value.data?.total_usage / 100)
          : 0,
        
        // 解析日志列表 (按时间倒序)
        logs: (includeLogs && logRes.status === 'fulfilled' && logRes.value?.data?.success)
          ? logRes.value.data.data.slice().reverse()
          : [],

        // 标记数据有效性 (只要订阅信息获取成功，通常认为 Key 有效)
        isValid,
        
        // 401 检测 (Unauthorized)
        isUnauthorized,

        // 原始错误信息（用于调试）
        errors: {
          subscription: includeSubscription && subRes.status === 'rejected' ? subRes.reason : null,
          usage: includeUsage && usageRes.status === 'rejected' ? usageRes.reason : null,
          logs: includeLogs && logRes.status === 'rejected' ? logRes.reason : null
        }
      };

    } catch (error) {
      console.error("[TokenService] Data fetch failed:", error);
      throw error;
    }
  }
};
