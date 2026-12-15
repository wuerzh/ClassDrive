<template>
  <div class="toast-stack" aria-live="polite" role="status" data-testid="toast-stack">
    <div
      v-for="item in visibleItems"
      :key="item.id"
      class="toast"
      :class="`toast--${item.tone}`"
      data-testid="toast-item"
    >
      <span class="toast__icon" aria-hidden="true">
        <svg v-if="item.tone === 'success'" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg>
        <svg v-else-if="item.tone === 'error'" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
        <svg v-else viewBox="0 0 24 24"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg>
      </span>
      <span class="toast__text">{{ item.text }}</span>
      <button
        class="toast__close"
        type="button"
        :aria-label="`关闭通知: ${item.text}`"
        :data-testid="`toast-close-${item.id}`"
        @click="toastStore.remove(item.id)"
      >
        &times;
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useToastStore } from "@/stores/toast";

const toastStore = useToastStore();

const MAX_VISIBLE_TOASTS = 5;

const visibleItems = computed(() => {
  return toastStore.items.slice(0, MAX_VISIBLE_TOASTS);
});
</script>

<style scoped>
.toast-stack {
  position: fixed;
  right: 16px;
  top: 16px;
  display: grid;
  gap: 8px;
  z-index: 2100;
  pointer-events: none;
}

.toast {
  pointer-events: auto;
}

.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 220px;
  padding: 12px 14px;
  border-radius: 14px;
  color: #fff;
  box-shadow: 0 16px 30px rgba(15, 23, 42, 0.22);
  animation: toast-in 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

.toast__icon {
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
}

.toast__icon svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.toast--success {
  background: var(--success);
}

.toast--warning {
  background: var(--accent-warning);
}

.toast--error {
  background: var(--danger);
}

.toast__text {
  flex: 1;
  min-width: 0;
  line-height: 1.45;
}

@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateX(16px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}

.toast__close {
  flex: none;
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  opacity: 0.7;
  transition: opacity 0.15s;
}

.toast__close:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.3);
}
</style>
