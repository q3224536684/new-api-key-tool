# 令牌信息查询核心 API 接入文档

本文档专注于 **API 数据获取层** 的实现，详细定义了如何通过 HTTP 接口与后端服务交互，以获取 API Key 的订阅信息、使用量及调用日志。

## 1. 核心 API 概览

本模块依赖三个核心 HTTP 接口来组装完整的令牌数据。建议在后端或前端的数据服务层（Service Layer）封装这些调用。

| 接口名称 | 作用 | 请求方式 | 关键参数 |
| :--- | :--- | :--- | :--- |
| **Subscription API** | 获取账户总额度 (Hard Limit) | `GET` | Header: `Authorization` |
| **Usage API** | 获取指定时间段的消耗金额 | `GET` | Query: `start_date`, `end_date` |
| **Log API** | 获取详细的调用日志记录 | `GET` | Query: `key` |

---

## 2. 接口详细规范

### 2.1 获取订阅信息 (Subscription)
用于查询账户的额度上限（Hard Limit）。

- **Endpoint**: `/v1/dashboard/billing/subscription`
- **Method**: `GET`
- **Authentication**: Bearer Token
  - Header: `Authorization: Bearer <sk-key>`

#### 响应结构 (JSON)
```json
{
  "object": "billing_subscription",
  "has_payment_method": true,
  "hard_limit_usd": 120.0,      // [核心字段] 账户总额度（单位：美元）
  "soft_limit_usd": 90.0,       // 软限制额度
  "system_hard_limit_usd": 120.0,
  "access_until": 1700000000
}
```

### 2.2 获取使用量统计 (Usage)
用于查询特定日期范围内的 Token 消耗总额。

- **Endpoint**: `/v1/dashboard/billing/usage`
- **Method**: `GET`
- **Authentication**: Bearer Token
  - Header: `Authorization: Bearer <sk-key>`

#### 请求参数 (Query)
| 参数 | 类型 | 必填 | 说明 | 示例 |
| :--- | :--- | :--- | :--- | :--- |
| `start_date` | string | 是 | 开始日期 (YYYY-MM-DD) | `2023-01-01` |
| `end_date` | string | 是 | 结束日期 (YYYY-MM-DD) | `2023-04-01` |

#### 响应结构 (JSON)
```json
{
  "object": "list",
  "total_usage": 5000,    // [核心字段] 总消耗量（注意单位通常为美分 cents）
                          // 实际显示金额 = total_usage / 100
  "daily_costs": [ ... ]  // 每日消耗详情（可选处理）
}
```

### 2.3 获取调用日志详情 (Token Logs)
获取该令牌的历史调用记录列表。

- **Endpoint**: `/api/log/token`
- **Method**: `GET`
- **Authentication**: **Query Parameter** (非 Header)

#### 请求参数 (Query)
| 参数 | 类型 | 必填 | 说明 | 示例 |
| :--- | :--- | :--- | :--- | :--- |
| `key` | string | 是 | 完整的 API Key | `sk-abcdefg...` |

#### 响应结构 (JSON)
```json
{
  "success": true,        // 请求状态
  "message": "",          // 错误信息（如果有）
  "data": [               // 日志列表数组
    {
      "created_at": 1678888888,  // 调用时间戳 (秒)
      "type": 1,                 // 调用类型
      "token_name": "MyKey",     // 令牌别名
      "model": "gpt-4",          // 使用模型
      "quota": 100,              // 消耗额度
      "content": "..."           // 提示词/响应片段
    }
    // ... 更多记录
  ]
}
```

---

## 3. 数据层接入实现 (Reference Implementation)

以下代码展示了如何封装一个纯粹的数据获取服务 `TokenService`。该实现不依赖任何 UI 框架。

### 3.1 核心代码逻辑

```javascript
import axios from 'axios';

/**
 * 令牌数据服务
 */
export const TokenService = {
  
  /**
   * 并行获取所有核心数据
   * @param {string} apiKey - 目标令牌
   * @param {string} baseUrl - API 基础地址
   * @returns {Promise<Object>} 聚合后的数据对象
   */
  async getAllData(apiKey, baseUrl) {
    // 1. 准备请求头
    const authHeader = { Authorization: `Bearer ${apiKey}` };
    
    // 2. 计算日期范围 (默认查询过去100天)
    const now = new Date();
    const start = new Date(now.getTime() - 100 * 24 * 3600 * 1000);
    const dateRange = {
      start_date: start.toISOString().split('T')[0], // YYYY-MM-DD
      end_date: now.toISOString().split('T')[0]
    };

    // 3. 并行发起请求
    try {
      const [subRes, usageRes, logRes] = await Promise.allSettled([
        // Request A: 订阅信息
        axios.get(`${baseUrl}/v1/dashboard/billing/subscription`, { headers: authHeader }),
        
        // Request B: 使用量
        axios.get(`${baseUrl}/v1/dashboard/billing/usage`, { 
          headers: authHeader,
          params: dateRange 
        }),
        
        // Request C: 日志详情 (注意 key 在 query 中)
        axios.get(`${baseUrl}/api/log/token`, { 
          params: { key: apiKey } 
        })
      ]);

      // 4. 数据聚合与归一化处理
      return {
        // 解析余额 (Hard Limit)
        balance: subRes.status === 'fulfilled' 
          ? subRes.value.data.hard_limit_usd 
          : 0,
          
        // 解析已用额度 (转换单位：分 -> 元)
        usage: usageRes.status === 'fulfilled' 
          ? (usageRes.value.data.total_usage / 100) 
          : 0,
          
        // 解析日志列表 (按时间倒序)
        logs: (logRes.status === 'fulfilled' && logRes.value.data.success)
          ? logRes.value.data.data.reverse()
          : [],
          
        // 标记数据有效性
        isValid: subRes.status === 'fulfilled'
      };

    } catch (error) {
      console.error("[TokenService] Data fetch failed:", error);
      throw error;
    }
  }
};
```

### 3.2 调用示例

```javascript
// 在业务逻辑中调用
const apiKey = "sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";
const apiHost = "https://api.openai.com";

TokenService.getAllData(apiKey, apiHost)
  .then(data => {
    console.log(`账户总额度: $${data.balance}`);
    console.log(`已使用: $${data.usage}`);
    console.log(`最近调用: ${data.logs.length} 条记录`);
  })
  .catch(err => {
    console.error("查询失败，请检查 Key 是否有效");
  });
```

---

## 4. 异常处理与注意事项

### 4.1 认证错误 (401 Unauthorized)
*   **场景**：API Key 无效、已过期或被封禁。
*   **处理**：当 `Subscription` 或 `Usage` 接口返回 401 状态码时，应立即停止后续请求，并标记该 Key 为无效。

### 4.2 额度单位换算
*   **关键点**：`Usage` 接口返回的 `total_usage` 单位通常为 **分 (cents)**，展示时必须除以 100。
*   **差异处理**：部分非标准 API (如某些中转站) 可能直接返回美元单位。建议增加配置项或自适应逻辑（如数值过大时判断为分）。

### 4.3 跨域 (CORS)
*   **问题**：浏览器直接调用第三方 API 时常遇到 CORS 限制。
*   **解决方案**：
    1.  **服务端代理**：推荐方式。前端请求 -> 自家后端 -> 目标 API。
    2.  **配置允许**：若目标 API 支持，需在其 Access-Control-Allow-Origin 中添加你的域名。

### 4.4 数据时效性
*   `Usage` 数据通常有 5-10 分钟的延迟，并非实时更新。
*   `Logs` 数据通常是实时的，但在高并发下可能有微小延迟。

