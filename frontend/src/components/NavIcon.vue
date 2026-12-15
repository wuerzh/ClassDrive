<template>
  <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path :d="path" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { navIconPath } from "@/utils/nav-icons";

const props = defineProps<{
  name: string;
}>();

const path = computed(() => navIconPath(props.name));
</script>
