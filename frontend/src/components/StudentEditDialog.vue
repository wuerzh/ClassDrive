<template>
  <div
    v-if="open"
    ref="dialogBackdropRef"
    class="copy-dialog-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="student-edit-title"
    @click.self="emit('cancel')"
  >
    <section class="copy-dialog" data-testid="student-edit-dialog">
      <div class="copy-dialog__header">
        <div>
          <div class="copy-dialog__eyebrow">{{ eyebrow }}</div>
          <h3 id="student-edit-title" class="copy-dialog__title">{{ title }}</h3>
        </div>
        <button
          class="button button--ghost"
          type="button"
          :disabled="loading"
          data-testid="student-edit-cancel-top"
          @click="emit('cancel')"
        >
          关闭
        </button>
      </div>

      <label class="field">
        <span>学号</span>
        <input v-model="draftStudentNo" class="copy-dialog__search" type="text" data-testid="student-edit-no" @keyup.enter="handleEnter" />
      </label>

      <label class="field">
        <span>姓名</span>
        <input v-model="draftDisplayName" class="copy-dialog__search" type="text" data-testid="student-edit-name" @keyup.enter="handleEnter" />
      </label>

      <div class="copy-dialog__actions">
        <button class="button" type="button" :disabled="loading" data-testid="student-edit-cancel" @click="emit('cancel')">
          取消
        </button>
        <button class="button button--primary" type="button" data-testid="student-edit-confirm" :disabled="confirmDisabled || loading" @click="submit">
          {{ confirmLabel }}
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useFocusTrap } from "@/composables/useFocusTrap";

const props = defineProps<{
  open: boolean;
  studentNo: string;
  displayName: string;
  title?: string;
  eyebrow?: string;
  confirmLabel?: string;
  loading?: boolean;
}>();

const emit = defineEmits<{
  cancel: [];
  confirm: [payload: { studentNo: string; displayName: string }];
}>();

const dialogBackdropRef = ref<HTMLElement | null>(null);
const openRef = computed(() => props.open);

useFocusTrap(dialogBackdropRef, () => emit("cancel"), openRef);

const draftStudentNo = ref("");
const draftDisplayName = ref("");

const title = computed(() => props.title ?? "编辑学生信息");
const eyebrow = computed(() => props.eyebrow ?? "学生编辑");
const confirmLabel = computed(() => props.confirmLabel ?? "保存修改");

watch(
  () => [props.open, props.studentNo, props.displayName] as const,
  ([open, studentNo, displayName]) => {
    if (!open) {
      return;
    }
    draftStudentNo.value = studentNo;
    draftDisplayName.value = displayName;
  },
  { immediate: true },
);

const confirmDisabled = computed(() => {
  return !draftStudentNo.value.trim() || !draftDisplayName.value.trim();
});

function submit() {
  if (confirmDisabled.value || props.loading) {
    return;
  }
  emit("confirm", {
    studentNo: draftStudentNo.value.trim(),
    displayName: draftDisplayName.value.trim(),
  });
}

function handleEnter(event: KeyboardEvent): void {
  if (event.isComposing) {
    return;
  }
  submit();
}
</script>
