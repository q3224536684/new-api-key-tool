<template>
  <div class="card p-4 flex flex-col gap-4">
    <div class="flex justify-between items-center border-b pb-3" style="border-color: var(--color-border);">
      <h3 class="m-0 text-base font-bold">{{ isEdit ? '编辑令牌' : '添加令牌' }}</h3>
      <button class="btn-icon" @click="$emit('cancel')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
    
    <div v-if="attempted && errors.form" class="p-3 rounded-md bg-danger-light border border-danger-light text-danger text-xs flex items-start gap-2">
      <svg class="shrink-0 mt-0.5" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
      {{ errors.form }}
    </div>

    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-2">
        <label class="text-xs font-medium text-secondary">名称</label>
        <input v-model="form.name" class="input text-xs" placeholder="例如: 公司 GPT-4" autofocus />
        <div v-if="attempted && errors.name" class="text-xs text-danger">{{ errors.name }}</div>
      </div>

      <div class="flex flex-col gap-2">
        <label class="text-xs font-medium text-secondary">Base URL</label>
        <input v-model="form.baseUrl" class="input font-mono text-xs" placeholder="https://api.openai.com" />
        <div v-if="attempted && errors.baseUrl" class="text-xs text-danger">{{ errors.baseUrl }}</div>
      </div>

      <div class="flex flex-col gap-2">
        <label class="text-xs font-medium text-secondary">API Key</label>
        <input v-model="form.key" class="input font-mono text-xs" placeholder="sk-..." />
        <div v-if="attempted && errors.key" class="text-xs text-danger">{{ errors.key }}</div>
      </div>
    </div>

    <div class="flex justify-end gap-3 mt-2 pt-3 border-t" style="border-color: var(--color-border);">
      <button class="btn btn-outline" @click="$emit('cancel')">取消</button>
      <button class="btn btn-primary" @click="save">保存配置</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';

const props = defineProps({
  initialData: Object
});

const emit = defineEmits(['save', 'cancel']);

const form = ref({
  name: '',
  key: '',
  baseUrl: ''
});

const attempted = ref(false);
const errors = ref({
  form: '',
  name: '',
  baseUrl: '',
  key: ''
});

const isEdit = computed(() => !!props.initialData);

watch(() => props.initialData, (newVal) => {
  if (newVal) {
    form.value = { ...newVal };
  } else {
    form.value = { name: '', key: '', baseUrl: '' };
  }
  attempted.value = false;
  errors.value = { form: '', name: '', baseUrl: '', key: '' };
}, { immediate: true });

const isValid = computed(() => {
  return form.value.name && form.value.key && form.value.baseUrl;
});

function validate() {
  const name = (form.value.name || '').trim();
  const baseUrl = (form.value.baseUrl || '').trim();
  const key = (form.value.key || '').trim();

  const nextErrors = {
    form: '',
    name: name ? '' : '请输入名称',
    baseUrl: baseUrl ? '' : '请输入 Base URL',
    key: key ? '' : '请输入 API Key'
  };

  const ok = !nextErrors.name && !nextErrors.baseUrl && !nextErrors.key;
  nextErrors.form = ok ? '' : '请先补全必填项后再保存';

  errors.value = nextErrors;
  return ok;
}

function save() {
  attempted.value = true;
  if (!validate()) return;
  emit('save', {
    ...form.value,
    name: form.value.name.trim(),
    baseUrl: form.value.baseUrl.trim(),
    key: form.value.key.trim()
  });
}
</script>
