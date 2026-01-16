/**
 * 格式化货币
 * @param {number} value - 金额
 * @param {string} currency - 货币符号
 */
export function formatCurrency(value, currency = '$') {
  return `${currency}${Number(value).toFixed(2)}`;
}

/**
 * 格式化日期
 * @param {number|string} timestamp - 时间戳或日期字符串
 */
export function formatDate(timestamp) {
  if (!timestamp) return '-';
  // 如果是秒级时间戳（API常见），转换为毫秒
  const date = new Date(typeof timestamp === 'number' && timestamp < 10000000000 ? timestamp * 1000 : timestamp);
  return date.toLocaleString();
}

/**
 * 生成UUID
 */
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
