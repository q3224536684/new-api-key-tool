<template>
  <div class="card card-hover p-4 flex flex-col gap-3">
    <!-- Header Row -->
    <div class="flex justify-between items-start">
      <div class="flex flex-col gap-1 w-64 shrink-0">
        <div class="flex items-center gap-2 min-w-0">
          <h3 class="m-0 text-sm font-bold text-main truncate flex-1 min-w-0" :title="token.name">{{ token.name }}</h3>
          <span v-if="isValid !== null" class="badge shrink-0" :class="isValid ? 'badge-success' : 'badge-danger'">
            {{ isValid ? '有效' : '无效' }}
          </span>
        </div>
        <p class="text-xs font-mono text-secondary bg-mute rounded-sm px-1 py-0.5 border border-transparent truncate w-full"
          :title="maskedKey">
          {{ maskedKey }}
        </p>
      </div>

      <!-- Action Toolbar -->
      <div class="flex items-center gap-2">
        <button class="btn-icon" @click.stop="$emit('refresh', token)" :disabled="loading" title="刷新">
          <span v-if="loading">...</span>
          <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
          </svg>
        </button>
        <button class="btn-icon" @click.stop="$emit('edit', token)" title="编辑">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button class="btn-icon btn-icon-danger" @click.stop="$emit('delete', token)" title="删除">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
    </div>

    <!-- Divider -->
    <div style="height: 1px; background-color: var(--color-border); width: 100%;"></div>

    <!-- Data Grid -->
    <div v-if="stats" class="grid grid-cols-3 gap-4">
      <div class="flex flex-col gap-1">
        <span class="text-xs text-tertiary">总额度</span>
        <span class="text-sm font-medium font-mono">{{ formatCurrency(stats.balance) }}</span>
      </div>
      <div class="flex flex-col gap-1">
        <span class="text-xs text-tertiary">已使用</span>
        <span class="text-sm font-medium font-mono">{{ formatCurrency(stats.usage) }}</span>
      </div>
      <div class="flex flex-col gap-1">
        <span class="text-xs text-tertiary">剩余</span>
        <span class="text-sm font-medium font-mono" :class="remainingClass">{{ formatCurrency(stats.balance -
          stats.usage) }}</span>
      </div>
    </div>

    <div v-else-if="error" class="text-xs text-danger bg-danger-light p-2 rounded-sm"
      style="color: var(--color-danger);">
      {{ error }}
    </div>

    <div v-else class="text-xs text-tertiary flex items-center gap-2">
      <span class="w-2 h-2 rounded-full" style="background-color: var(--color-border);"></span>
      等待刷新
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { formatCurrency } from '../utils';

const props = defineProps({
  token: Object,
  stats: Object,
  loading: Boolean,
  error: String
});

const maskedKey = computed(() => {
  if (!props.token.key) return '';
  return props.token.key.slice(0, 3) + '••••••••' + props.token.key.slice(-4);
});

const remainingClass = computed(() => {
  if (!props.stats) return '';
  const remaining = props.stats.balance - props.stats.usage;
  if (remaining <= 0) return 'text-disabled';
  return 'text-main';
});

const isValid = computed(() => {
  if (props.stats) return props.stats.isValid;
  return null;
});
</script>

<style scoped>
/* Optional: specific tweaks */
.text-main {
  color: var(--color-text-main);
}
</style>
