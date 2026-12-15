<template>
  <header class="topbar" :class="{ 'topbar--mobile-wrap': showFilesClassSelect || Boolean(topbarBackTarget) }">
    <div class="topbar__context-block">
      <RouterLink
        v-if="topbarBackTarget"
        class="button button--ghost topbar__back-button"
        :to="topbarBackTarget"
        data-testid="topbar-back"
        aria-label="返回列表"
      >
        ↩
      </RouterLink>
      <div class="topbar__context" data-testid="topbar-context">{{ title }}</div>
      <select
        v-if="showFilesClassSelect"
        v-model.number="selectedClassId"
        class="topbar__class-select"
        data-testid="files-class-select"
        aria-label="切换班级资料"
        @change="changeFilesClass"
      >
        <option v-for="item in classes" :key="item.id" :value="item.id">
          {{ item.name }}
        </option>
      </select>
    </div>
    <div class="topbar__actions">
      <button
        class="button button--ghost topbar__command-trigger"
        type="button"
        data-testid="command-palette-open"
        aria-label="打开快捷命令"
        @click="openCommandPalette"
      >
        <NavIcon name="search" class="topbar__command-icon" />
        <span class="topbar__command-label">快捷命令</span>
        <kbd class="topbar__kbd">Ctrl K</kbd>
      </button>
      <div class="topbar__user-chip">
        <span class="topbar__avatar" aria-hidden="true">{{ avatarInitial }}</span>
        <span class="topbar__user">{{ authStore.user?.displayName }}</span>
      </div>
      <button
        class="button button--ghost topbar__theme-toggle"
        type="button"
        data-testid="theme-toggle"
        @click="toggleTheme"
      >
        <NavIcon name="theme" class="topbar__button-icon" />
        <span>{{ currentTheme === "dark" ? "浅色" : "深色" }}</span>
      </button>
      <button class="button button--ghost topbar__logout" type="button" @click="handleLogout">退出</button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";
import { computed, ref, watch } from "vue";
import { isNavigationFailure, RouterLink, useRoute, useRouter, type LocationQueryRaw } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useClassesStore } from "@/stores/classes";
import NavIcon from "@/components/NavIcon.vue";
import { useTheme } from "@/utils/theme";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const classesStore = useClassesStore();
const { classes } = storeToRefs(classesStore);
const { currentTheme, toggleTheme } = useTheme();

const title = computed(() => String(route.meta.title ?? "工作台"));
const avatarInitial = computed(() => {
  const name = (authStore.user?.displayName ?? "").trim();
  return name ? name.slice(0, 1).toUpperCase() : "师";
});
const showFilesClassSelect = computed(() => route.name === "files-class" || route.path.startsWith("/files/classes/"));
const topbarBackTarget = computed(() => {
  if (route.name !== "assignment-detail") {
    return "";
  }
  const classId = parseRouteClassId();
  return classId > 0 ? `/assignments/classes/${classId}` : "/assignments";
});
const selectedClassId = ref(parseRouteClassId());

function parseRouteClassId(): number {
  const raw = Array.isArray(route.params.classId) ? route.params.classId[0] : route.params.classId;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

async function ensureFilesClassesLoaded(): Promise<void> {
  if (!showFilesClassSelect.value || classes.value.length > 0) {
    return;
  }
  await classesStore.load();
}

async function changeFilesClass(): Promise<void> {
  if (!selectedClassId.value) {
    return;
  }
  const query: LocationQueryRaw = { ...route.query };
  delete query.page;
  const result = await router.push({
    path: `/files/classes/${selectedClassId.value}`,
    query,
  });
  if (isNavigationFailure(result)) {
    selectedClassId.value = parseRouteClassId();
  }
}

async function handleLogout() {
  await authStore.logout();
  await router.push("/login");
}

function openCommandPalette() {
  window.dispatchEvent(new CustomEvent("classdrive:open-command-palette"));
}

watch(
  () => route.params.classId,
  () => {
    selectedClassId.value = parseRouteClassId();
  },
  { immediate: true },
);

watch(
  showFilesClassSelect,
  () => {
    void ensureFilesClassesLoaded();
  },
  { immediate: true },
);
</script>
