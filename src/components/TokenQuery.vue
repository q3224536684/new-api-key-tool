<template>
  <div class="flex flex-col gap-6">
    <!-- Search Form -->
    <div class="card p-4 flex flex-col gap-4">
      <div class="grid gap-4">
        <div class="flex flex-col gap-2">
          <label class="text-xs font-medium text-secondary">Base URL</label>
          <div class="relative">
            <input 
              v-model="form.baseUrl" 
              class="input font-mono text-xs w-full" 
              placeholder="https://api.openai.com" 
              @keyup.enter="handleQuery"
            />
          </div>
        </div>
        
        <div class="flex flex-col gap-2">
          <label class="text-xs font-medium text-secondary">API Key</label>
          <div class="relative">
            <input 
              v-model="form.key" 
              class="input font-mono text-xs w-full" 
              placeholder="sk-..." 
              @keyup.enter="handleQuery"
            />
          </div>
        </div>
      </div>

      <div class="flex justify-end pt-2">
        <button 
          class="btn btn-primary w-full sm:w-auto" 
          @click="handleQuery" 
          :disabled="loading || !isValidInput"
        >
          <span v-if="loading" class="flex items-center gap-2">
            <svg class="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"></path>
            </svg>
            查询中...
          </span>
          <span v-else>查询详情</span>
        </button>
      </div>
    </div>

    <!-- Error Message -->
    <div v-if="error" class="p-3 rounded-md bg-danger-light border border-danger-light text-danger text-xs flex items-start gap-2">
      <svg class="shrink-0 mt-0.5" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
      {{ error }}
    </div>

    <!-- Result Display -->
    <div v-if="result" class="card p-4 flex flex-col gap-4 animate-in">
      <div class="flex justify-between items-start border-b pb-3" style="border-color: var(--color-border);">
        <div class="flex flex-col gap-1">
          <h3 class="m-0 text-base font-bold text-main">查询结果</h3>
          <div class="flex items-center gap-2">
            <span class="badge" :class="result.isValid ? 'badge-success' : 'badge-warning'">
              {{ result.isValid ? '有效令牌' : '可能失效' }}
            </span>
            <span class="text-xs text-tertiary font-mono">{{ result.usageModel }}</span>
          </div>
        </div>
        <button class="btn btn-outline" @click="openSaveDialog">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mr-1">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
            <polyline points="17 21 17 13 7 13 7 21"></polyline>
            <polyline points="7 3 7 8 15 8"></polyline>
          </svg>
          保存到列表
        </button>
      </div>

      <div class="grid grid-cols-3 gap-4">
        <div class="flex flex-col gap-1">
          <span class="text-xs text-tertiary">总额度</span>
          <span class="text-sm font-medium font-mono">{{ formatCurrency(result.balance) }}</span>
        </div>
        <div class="flex flex-col gap-1">
          <span class="text-xs text-tertiary">已使用</span>
          <span class="text-sm font-medium font-mono">{{ formatCurrency(result.usage) }}</span>
        </div>
        <div class="flex flex-col gap-1">
          <span class="text-xs text-tertiary">剩余</span>
          <span class="text-sm font-medium font-mono" :class="getRemainingClass(result)">
            {{ formatCurrency(result.balance - result.usage) }}
          </span>
        </div>
      </div>
      
      <!-- Detailed Info (Optional, simple list for now) -->
      <div class="text-xs text-secondary bg-mute p-3 rounded-md font-mono break-all">
        <div v-if="result.subLabel" class="mb-1">Plan: {{ result.subLabel }}</div>
        <div>Expire: {{ result.expireTime ? new Date(result.expireTime * 1000).toLocaleDateString() : 'Never' }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { TokenService } from '../api/token';
import { formatCurrency } from '../utils';

const emit = defineEmits(['save', 'alert']);

const form = ref({
  baseUrl: '',
  key: ''
});

const loading = ref(false);
const error = ref(null);
const result = ref(null);

const isValidInput = computed(() => {
  return form.value.baseUrl && form.value.key;
});

async function handleQuery() {
  if (!isValidInput.value) return;
  
  loading.value = true;
  error.value = null;
  result.value = null;

  try {
    const data = await TokenService.getAllData(form.value.key, form.value.baseUrl);
    
    if (data.isUnauthorized) {
      emit('alert', {
        title: 'INVALID TOKEN',
        message: '401 Unauthorized。该 API Key 无效或已过期。'
      });
    }

    result.value = data;
  } catch (err) {
    console.error(err);
    error.value = err.message || '查询失败，请检查 Key 或 Base URL 是否正确';
  } finally {
    loading.value = false;
  }
}

function getRemainingClass(stats) {
  const remaining = stats.balance - stats.usage;
  if (remaining <= 0) return 'text-disabled';
  return 'text-main';
}

function openSaveDialog() {
  // Emit event to parent to open save dialog with pre-filled data
  emit('save', {
    key: form.value.key,
    baseUrl: form.value.baseUrl,
    // Try to guess a name
    name: `API Key (${form.value.key.slice(0, 4)}...${form.value.key.slice(-4)})`
  });
}
</script>

<style scoped>
.animate-spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.animate-in {
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
