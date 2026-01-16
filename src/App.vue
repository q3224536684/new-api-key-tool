<template>
  <div class="app-container min-h-screen p-4 sm:p-8 font-mono">
    <div class="max-w-3xl mx-auto flex flex-col gap-6 p-6 bg-surface border-thick shadow-hard">
      <!-- Header -->
      <header class="flex flex-col gap-4">
        <div class="flex justify-between items-end">
          <div class="flex flex-col gap-1">
            <h1 class="m-0 text-xl font-bold tracking-tight text-primary flex items-center gap-2">
              <span class="text-3xl">👾</span> TOKENS
            </h1>
            <p class="m-0 text-xs text-secondary uppercase tracking-widest">INSERT COIN TO MANAGE API KEYS</p>
          </div>
          <button v-if="activeTab === 'list'" class="btn btn-primary" @click="openCreateForm">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mr-1">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            新建令牌
          </button>
        </div>

        <!-- Tabs -->
        <div class="flex items-center gap-6 text-sm font-medium border-b" style="border-color: var(--color-border);">
          <button 
            class="pb-2 border-b-2 transition-colors px-1"
            :class="activeTab === 'query' ? 'border-primary text-main' : 'border-transparent text-secondary hover:text-main'"
            @click="activeTab = 'query'"
          >
            快速查询
          </button>
          <button 
            class="pb-2 border-b-2 transition-colors px-1"
            :class="activeTab === 'list' ? 'border-primary text-main' : 'border-transparent text-secondary hover:text-main'"
            @click="activeTab = 'list'"
          >
            我的令牌
          </button>
        </div>
      </header>

      <!-- Main Content -->
      <main>
        <!-- List View -->
        <div v-if="activeTab === 'list'" class="flex flex-col gap-6">
          <div v-if="tokens.length === 0" class="flex flex-col items-center justify-center py-12 rounded-lg border border-dashed" style="border-color: var(--color-border); background-color: var(--color-bg-surface);">
            <div class="p-3 rounded-full bg-mute mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="color: var(--color-text-tertiary);">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </div>
            <h3 class="text-sm font-medium m-0">暂无令牌</h3>
            <p class="text-xs text-secondary mt-1 mb-4">开始添加您的第一个 API Key</p>
            <button class="btn btn-outline" @click="openCreateForm">添加令牌</button>
          </div>

          <div v-else class="grid gap-3">
            <TokenCard
              v-for="token in tokens"
              :key="token.id"
              :token="token"
              :stats="statsMap[token.id]"
              :loading="loadingMap[token.id]"
              :error="errorMap[token.id]"
              @refresh="fetchStats"
              @edit="openEditForm"
              @delete="deleteToken"
            />
          </div>
        </div>

        <!-- Query View -->
        <TokenQuery 
          v-else-if="activeTab === 'query'" 
          @save="handleQuerySave"
          @alert="showAlert"
        />
      </main>
    </div>

    <!-- Alert Modal -->
    <PixelAlert 
      :show="alertState.show" 
      :title="alertState.title" 
      :message="alertState.message" 
      @close="closeAlert" 
    />

    <!-- Edit/Create Modal Overlay -->
    <Transition name="fade">
      <div v-if="showForm" class="fixed inset-0 z-100 flex items-center justify-center p-4 backdrop-blur-sm bg-overlay">
        <div class="w-full max-w-md shadow-md modal-content" @click.stop>
          <TokenForm
            :initial-data="editingToken"
            @save="handleSave"
            @cancel="closeForm"
          />
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import TokenCard from './components/TokenCard.vue';
import TokenForm from './components/TokenForm.vue';
import TokenQuery from './components/TokenQuery.vue';
import PixelAlert from './components/PixelAlert.vue';
import { StorageService } from './utils/storage';
import { TokenService } from './api/token';
import { generateId } from './utils';

// State
const activeTab = ref('query');
const tokens = ref([]);
const statsMap = reactive({});
const loadingMap = reactive({});
const errorMap = reactive({});
const showForm = ref(false);
const editingToken = ref(null);

const alertState = reactive({
  show: false,
  title: '',
  message: ''
});

// Lifecycle
onMounted(() => {
  loadTokens();
});

// Methods
function loadTokens() {
  tokens.value = StorageService.getTokens();
}

function openCreateForm(initialData = null) {
  // If initialData is an event object (click event), ignore it
  if (initialData && initialData.target) {
    editingToken.value = null;
  } else {
    editingToken.value = initialData;
  }
  showForm.value = true;
}

function openEditForm(token) {
  editingToken.value = { ...token };
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  editingToken.value = null;
}

function handleSave(formData) {
  if (editingToken.value && editingToken.value.id) {
    // Update existing token
    StorageService.updateToken({
      ...editingToken.value,
      ...formData
    });
  } else {
    // Create new token
    // Check if editingToken has pre-filled data but no ID (from query save)
    // Or it is null (from fresh create)
    StorageService.addToken({
      id: generateId(),
      created_at: Date.now(),
      ...formData
    });
  }
  
  loadTokens();
  closeForm();
  
  // Switch to list view if not already
  if (activeTab.value !== 'list') {
    activeTab.value = 'list';
  }
}

function handleQuerySave(data) {
  // Switch to list view is handled after save success, but we open modal first
  // We want to stay on query view until user confirms save in modal? 
  // Or maybe just open modal on top of query view.
  // Since modal is global (fixed inset-0), it works on top of any view.
  openCreateForm(data);
}

function deleteToken(token) {
  if (confirm(`确定要删除 "${token.name}" 吗？`)) {
    StorageService.removeToken(token.id);
    loadTokens();
    // Clear cache
    delete statsMap[token.id];
    delete loadingMap[token.id];
    delete errorMap[token.id];
  }
}

async function fetchStats(token) {
  loadingMap[token.id] = true;
  errorMap[token.id] = null;
  
  try {
    const data = await TokenService.getAllData(token.key, token.baseUrl);
    
    if (data.isUnauthorized) {
      showAlert({
        title: 'INVALID TOKEN',
        message: `令牌 "${token.name}" 验证失败 (401 Unauthorized)。请检查 API Key 是否正确或已过期。`
      });
    }

    statsMap[token.id] = data;
  } catch (err) {
    console.error(err);
    errorMap[token.id] = err.message || '查询失败';
  } finally {
    loadingMap[token.id] = false;
  }
}

function showAlert({ title, message }) {
  alertState.title = title;
  alertState.message = message;
  alertState.show = true;
}

function closeAlert() {
  alertState.show = false;
}
</script>

<style>
.app-container {
  min-height: 100vh;
  background-color: var(--color-bg-page);
  padding: var(--space-4);
  color: var(--color-text-main);
}

.backdrop-blur-sm {
  backdrop-filter: blur(2px);
}

.bg-overlay {
  background-color: rgba(0, 0, 0, 0.4);
}

/* Modal Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-active .modal-content,
.fade-leave-active .modal-content {
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease;
}

.fade-enter-from .modal-content,
.fade-leave-to .modal-content {
  opacity: 0;
  transform: scale(0.96) translateY(4px);
}

.border-primary {
  border-color: var(--color-primary);
}
.text-main {
  color: var(--color-text-main);
}
</style>
