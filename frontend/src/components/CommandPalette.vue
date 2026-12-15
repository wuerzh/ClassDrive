<template>
  <Transition name="command-palette-fade">
    <div
      v-if="open"
      ref="paletteBackdropRef"
      class="command-palette-backdrop"
      data-testid="command-palette"
      role="dialog"
      aria-modal="true"
      aria-label="快捷命令"
      @click.self="closePalette"
    >
      <section class="command-palette">
        <div class="command-palette__search">
          <NavIcon name="search" class="command-palette__search-icon" />
          <input
            ref="inputRef"
            v-model="query"
            class="command-palette__input"
            type="text"
            data-testid="command-palette-input"
            placeholder="搜索页面或操作…"
            aria-label="搜索快捷命令"
            autocomplete="off"
            spellcheck="false"
            @keydown.down.prevent="moveActive(1)"
            @keydown.up.prevent="moveActive(-1)"
            @keydown.enter.prevent="runActive"
            @keydown.esc.prevent="closePalette"
          />
          <kbd class="command-palette__kbd">ESC</kbd>
        </div>

        <div ref="listRef" class="command-palette__list" role="listbox" aria-label="快捷命令列表">
          <button
            v-for="(item, index) in filteredCommands"
            :key="item.id"
            class="command-palette__item"
            :class="{ 'is-active': index === activeIndex }"
            role="option"
            :aria-selected="index === activeIndex"
            type="button"
            :data-testid="`command-palette-item-${item.id}`"
            @mouseenter="activeIndex = index"
            @click="execute(item)"
          >
            <span class="command-palette__icon" aria-hidden="true">
              <NavIcon :name="item.icon" />
            </span>
            <span class="command-palette__copy">
              <strong>{{ item.label }}</strong>
              <small v-if="item.hint">{{ item.hint }}</small>
            </span>
            <span class="command-palette__group">{{ item.group }}</span>
          </button>
          <p v-if="!filteredCommands.length" class="command-palette__empty">没有匹配的命令</p>
        </div>

        <footer class="command-palette__footer">
          <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
          <span><kbd>Enter</kbd> 执行</span>
          <span><kbd>Ctrl</kbd> + <kbd>K</kbd> 打开</span>
          <span><kbd>/</kbd> 聚焦搜索框</span>
        </footer>
      </section>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import NavIcon from "@/components/NavIcon.vue";
import { useFocusTrap } from "@/composables/useFocusTrap";
import { useAuthStore } from "@/stores/auth";
import { useStudentAuthStore } from "@/stores/student-auth";
import { useTheme } from "@/utils/theme";

interface PaletteCommand {
  id: string;
  label: string;
  hint?: string;
  group: string;
  icon: string;
  run: () => unknown;
}

const router = useRouter();
const authStore = useAuthStore();
const studentAuthStore = useStudentAuthStore();
const { currentTheme, toggleTheme } = useTheme();

const open = ref(false);
const query = ref("");
const activeIndex = ref(0);
const inputRef = ref<HTMLInputElement | null>(null);
const paletteBackdropRef = ref<HTMLElement | null>(null);
const listRef = ref<HTMLElement | null>(null);

useFocusTrap(paletteBackdropRef, () => closePalette(), open);

const commands = computed<PaletteCommand[]>(() => {
  const list: PaletteCommand[] = [];
  const teacher = authStore.user;
  if (teacher) {
    list.push(
      { id: "library", label: "老师资料", hint: "上传、整理与分享老师资料", group: "资料空间", icon: "library", run: () => router.push("/files/library") },
      { id: "public", label: "公共资料", hint: "面向所有班级的公共文件", group: "资料空间", icon: "public", run: () => router.push("/files/public") },
      { id: "classes", label: "班级管理", hint: "班级、注册码与学生名单", group: "班级工作流", icon: "classes", run: () => router.push("/classes") },
      { id: "assignments", label: "作业管理", hint: "发布作业、批改与统计", group: "班级工作流", icon: "assignments", run: () => router.push("/assignments") },
      { id: "settings", label: "设置", hint: "个人设置与系统配置", group: "系统与账号", icon: "settings", run: () => router.push("/settings") },
    );
    if (teacher.role === "owner") {
      list.push(
        { id: "system-settings", label: "端口与系统设置", hint: "访问端口、上传面板与登录策略", group: "系统与账号", icon: "system", run: () => router.push("/settings/system") },
        { id: "teachers", label: "老师账号", hint: "新增、停用老师账号", group: "系统与账号", icon: "users", run: () => router.push("/settings/teachers") },
        { id: "audit-logs", label: "日志审计", hint: "登录与操作记录", group: "系统与账号", icon: "logs", run: () => router.push("/settings/logs") },
      );
    }
    list.push({ id: "profile", label: "个人设置", hint: "修改展示名称与登录密码", group: "系统与账号", icon: "user", run: () => router.push("/settings/profile") });
  }
  if (studentAuthStore.user) {
    list.push(
      { id: "student-assignments", label: "我的作业", hint: "查看并提交作业", group: "作业提交", icon: "student-assignments", run: () => router.push("/student/assignments") },
      { id: "student-public-files", label: "公共资料", hint: "查看公共学习资料", group: "学习资料", icon: "public", run: () => router.push("/student/files/public") },
      { id: "student-class-files", label: "班级资料", hint: "查看本班学习资料", group: "学习资料", icon: "library", run: () => router.push("/student/files/class") },
    );
  }
  list.push({
    id: "toggle-theme",
    label: currentTheme.value === "dark" ? "切换到浅色主题" : "切换到深色主题",
    hint: "调整界面明暗外观",
    group: "外观",
    icon: "theme",
    run: () => toggleTheme(),
  });
  return list;
});

const filteredCommands = computed(() => {
  const keyword = query.value.trim().toLowerCase();
  if (!keyword) {
    return commands.value;
  }
  return commands.value.filter((item) => `${item.label} ${item.hint ?? ""} ${item.group}`.toLowerCase().includes(keyword));
});

watch(filteredCommands, () => {
  activeIndex.value = 0;
});

watch(activeIndex, async (index) => {
  await nextTick();
  const item = listRef.value?.querySelectorAll<HTMLElement>(".command-palette__item")[index];
  item?.scrollIntoView?.({ block: "nearest" });
});

function openPalette() {
  open.value = true;
  query.value = "";
  activeIndex.value = 0;
  void nextTick(() => {
    inputRef.value?.focus();
    inputRef.value?.select();
  });
}

function closePalette() {
  open.value = false;
}

function togglePalette() {
  if (open.value) {
    closePalette();
  } else {
    openPalette();
  }
}

function moveActive(step: number) {
  const total = filteredCommands.value.length;
  if (total === 0) {
    return;
  }
  activeIndex.value = (activeIndex.value + step + total) % total;
}

function execute(item: PaletteCommand) {
  closePalette();
  void item.run();
}

function runActive() {
  const item = filteredCommands.value[activeIndex.value];
  if (item) {
    execute(item);
  }
}

function handleGlobalKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k") {
    event.preventDefault();
    togglePalette();
    return;
  }
  if (open.value && event.key === "Escape") {
    event.preventDefault();
    closePalette();
  }
}

function handleOpenEvent() {
  openPalette();
}

onMounted(() => {
  window.addEventListener("keydown", handleGlobalKeydown);
  window.addEventListener("classdrive:open-command-palette", handleOpenEvent);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleGlobalKeydown);
  window.removeEventListener("classdrive:open-command-palette", handleOpenEvent);
});
</script>

<style scoped>
.command-palette-backdrop {
  position: fixed;
  inset: 0;
  z-index: 6000;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 12vh 20px 24px;
  background: rgba(10, 18, 32, 0.46);
  backdrop-filter: blur(8px);
}

.command-palette {
  width: min(600px, 100%);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--border-strong) 80%, transparent);
  border-radius: 20px;
  background: var(--modal-surface);
  box-shadow: 0 32px 80px rgba(8, 16, 30, 0.32);
}

.command-palette__search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-soft);
  background: var(--bg-subtle);
}

.command-palette__search-icon {
  width: 18px;
  height: 18px;
  color: var(--text-muted);
}

.command-palette__input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text-primary);
  font-size: 1rem;
  font-weight: 600;
}

.command-palette__input::placeholder {
  color: var(--text-muted);
  font-weight: 500;
}

.command-palette__kbd {
  padding: 2px 6px;
  border: 1px solid var(--border-soft);
  border-radius: 6px;
  background: var(--bg-surface);
  color: var(--text-muted);
  font-size: 11px;
  font-family: var(--font-mono);
}

.command-palette__list {
  display: grid;
  gap: 4px;
  max-height: min(52vh, 420px);
  padding: 8px;
  overflow: auto;
}

.command-palette__item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--text-primary);
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s ease, transform 0.16s ease;
}

.command-palette__item.is-active {
  background: color-mix(in srgb, var(--accent-primary) 12%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent-primary) 24%, transparent);
}

.command-palette__icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  border-radius: 10px;
  background: color-mix(in srgb, var(--accent-primary) 10%, transparent);
  color: var(--accent-primary);
}

.command-palette__icon :deep(.nav-icon) {
  width: 18px;
  height: 18px;
}

.command-palette__copy {
  display: grid;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.command-palette__copy strong {
  font-size: 0.94rem;
}

.command-palette__copy small {
  color: var(--text-muted);
  font-size: 0.78rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.command-palette__group {
  flex: 0 0 auto;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--bg-muted);
  color: var(--text-secondary);
  font-size: 0.72rem;
  font-weight: 600;
}

.command-palette__empty {
  margin: 0;
  padding: 28px 16px;
  text-align: center;
  color: var(--text-muted);
}

.command-palette__footer {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 10px 16px;
  border-top: 1px solid var(--border-soft);
  background: var(--bg-subtle);
  color: var(--text-muted);
  font-size: 0.76rem;
}

.command-palette__footer span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.command-palette__footer kbd {
  padding: 1px 5px;
  border: 1px solid var(--border-soft);
  border-radius: 5px;
  background: var(--bg-surface);
  font-family: var(--font-mono);
  font-size: 10px;
}

.command-palette-fade-enter-active,
.command-palette-fade-leave-active {
  transition: opacity 0.16s ease;
}

.command-palette-fade-enter-active .command-palette,
.command-palette-fade-leave-active .command-palette {
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.16s ease;
}

.command-palette-fade-enter-from,
.command-palette-fade-leave-to {
  opacity: 0;
}

.command-palette-fade-enter-from .command-palette,
.command-palette-fade-leave-to .command-palette {
  transform: translateY(-8px) scale(0.985);
}
</style>
