<template>
  <div class="state-panel" :class="`state-panel--${tone}`" :data-testid="testId" :role="tone === 'error' ? 'alert' : 'status'">
    <span class="state-panel__icon" aria-hidden="true">
      <svg v-if="tone === 'error'" viewBox="0 0 24 24">
        <path d="M12 8v5M12 16h.01" />
        <circle cx="12" cy="12" r="9" />
      </svg>
      <svg v-else viewBox="0 0 24 24">
        <path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z" />
      </svg>
    </span>
    <div class="state-panel__copy">
      <h3 v-if="title" class="classes-card__title state-panel__title">{{ title }}</h3>
      <p :class="toneClass" class="state-panel__message">{{ message }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(defineProps<{
  title?: string;
  message: string;
  tone?: "info" | "error";
  testId?: string;
}>(), {
  title: "",
  tone: "info",
  testId: "state-panel",
});

const toneClass = computed(() => (props.tone === "error" ? "form-error" : "muted"));
</script>

<style scoped>
.state-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 28px 20px;
  border: 1px dashed var(--border-soft);
  border-radius: 18px;
  background: color-mix(in srgb, var(--bg-subtle) 72%, transparent);
  text-align: left;
}

.state-panel--error {
  border-color: color-mix(in srgb, var(--danger) 28%, transparent);
  background: color-mix(in srgb, var(--danger) 6%, transparent);
}

.state-panel__icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex: 0 0 auto;
  border-radius: 14px;
  background: color-mix(in srgb, var(--accent-primary) 10%, transparent);
  color: var(--accent-primary);
}

.state-panel--error .state-panel__icon {
  background: color-mix(in srgb, var(--danger) 12%, transparent);
  color: var(--danger);
}

.state-panel__icon svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.state-panel__copy {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.state-panel__title {
  margin: 0;
  color: var(--text-primary);
}

.state-panel__message {
  margin: 0;
  line-height: 1.6;
}
</style>
