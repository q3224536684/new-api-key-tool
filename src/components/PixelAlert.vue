<template>
  <Transition name="fade">
    <div v-if="show" class="fixed inset-0 z-200 flex items-center justify-center p-4 backdrop-blur-sm bg-overlay" @click="$emit('close')">
      <div class="w-full max-w-3xl bg-surface border-thick shadow-hard p-4 flex flex-col gap-4" @click.stop>
        <!-- Header -->
        <div class="flex justify-between items-start">
          <h3 class="m-0 text-base font-bold text-danger flex items-center gap-2">
            <span class="text-xl">⚠️</span> {{ title || 'ERROR' }}
          </h3>
          <button class="btn-icon" @click="$emit('close')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <!-- Content -->
        <p class="m-0 text-sm text-main font-mono leading-relaxed">
          {{ message }}
        </p>

        <!-- Footer -->
        <div class="flex justify-end pt-2">
          <button class="btn btn-primary w-full" @click="$emit('close')">
            CONFIRM
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
defineProps({
  show: Boolean,
  title: String,
  message: String
});

defineEmits(['close']);
</script>

<style scoped>
/* Reuse transitions from App.vue if possible, otherwise define here */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.1s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
