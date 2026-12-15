<template>
  <div
    v-if="open"
    ref="dialogBackdropRef"
    class="copy-dialog-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="share-manage-dialog-title"
    @click.self="handleClose"
  >
    <section class="copy-dialog copy-dialog--wide" data-testid="share-manage-dialog">
      <div class="copy-dialog__header">
        <div>
          <div class="copy-dialog__eyebrow">分享管理</div>
          <h3 id="share-manage-dialog-title" class="copy-dialog__title">老师资料分享列表</h3>
        </div>
        <button class="button button--ghost" type="button" @click="handleClose">
          关闭
        </button>
      </div>

      <div v-if="loading && shares.length === 0" class="share-manage-dialog__empty">
        <p class="muted">正在加载分享列表...</p>
      </div>

      <div v-else-if="shares.length === 0" class="share-manage-dialog__empty">
        <p class="muted">暂无分享记录</p>
      </div>

      <div v-else class="share-manage-dialog__list">
        <table class="share-manage-dialog__table">
          <thead>
            <tr>
              <th>分享对象</th>
              <th>权限</th>
              <th>状态</th>
              <th>访问次数</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="share in shares" :key="share.id" :data-testid="`share-row-${share.id}`">
              <td>
                <div class="share-manage-dialog__entry">
                  <span class="share-manage-dialog__icon">{{ share.entryKind === "dir" ? "📁" : "📄" }}</span>
                  <span>{{ share.entryName }}</span>
                </div>
              </td>
              <td>{{ share.permission === "view" ? "仅查看" : "允许下载" }}</td>
              <td>
                <span :class="['share-manage-dialog__status', `share-manage-dialog__status--${share.status}`]">
                  {{ formatStatus(share) }}
                </span>
              </td>
              <td>{{ share.accessCount }}</td>
              <td>{{ formatDate(share.createdAt) }}</td>
              <td>
                <div class="share-manage-dialog__actions">
                  <button
                    type="button"
                    class="button button--sm"
                    :data-testid="`share-copy-${share.id}`"
                    @click.stop="handleCopy(share)"
                  >
                    复制
                  </button>
                  <button
                    v-if="!share.disabled"
                    type="button"
                    class="button button--sm"
                    :data-testid="`share-edit-${share.id}`"
                    @click="handleEdit(share)"
                  >
                    编辑
                  </button>
                  <button
                    v-if="share.requiresAccessCode"
                    type="button"
                    class="button button--sm"
                    :data-testid="`share-reset-code-${share.id}`"
                    :disabled="resettingShareId !== null"
                    @click="handleResetCode(share)"
                  >
                    重置安全码
                  </button>
                  <button
                    type="button"
                    class="button button--sm"
                    :data-testid="`share-toggle-${share.id}`"
                    @click="handleToggle(share)"
                  >
                    {{ share.disabled ? "启用" : "停用" }}
                  </button>
                  <button
                    type="button"
                    class="button button--sm"
                    :data-testid="`share-delete-${share.id}`"
                    @click="handleDelete(share)"
                  >
                    删除
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <ShareEditDialog
      :open="editDialogOpen"
      :share="editingShare"
      @close="editDialogOpen = false"
      @updated="handleUpdated"
    />
    <ConfirmDialog
      :open="pendingDeleteShare !== null"
      title="确认删除分享"
      :message="pendingDeleteShare ? `确定删除对“${pendingDeleteShare.entryName}”的分享吗？此操作不可恢复。` : ''"
      test-id-prefix="share-delete"
      confirm-label="确认删除"
      confirm-tone="danger"
      @cancel="pendingDeleteShare = null"
      @confirm="confirmDeleteShare"
    />
    <ConfirmDialog
      :open="pendingResetShare !== null"
      title="确认重置安全码"
      :message="pendingResetShare ? `确定重置“${pendingResetShare.entryName}”分享的安全码吗？旧安全码及已通过验证的访客会话将立即失效。` : ''"
      test-id-prefix="share-reset-code"
      confirm-label="确认重置"
      confirm-tone="danger"
      @cancel="pendingResetShare = null"
      @confirm="confirmResetCode"
    />
    <div
      v-if="resetCodeResult"
      ref="resetResultBackdropRef"
      class="copy-dialog-backdrop share-reset-result-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-reset-result-title"
      @click.self="closeResetResult"
    >
      <section class="copy-dialog" data-testid="share-reset-result-dialog">
        <div class="copy-dialog__header">
          <div>
            <div class="copy-dialog__eyebrow">安全码已重置</div>
            <h3 id="share-reset-result-title" class="copy-dialog__title">{{ resetCodeResult.entryName }}</h3>
          </div>
          <button
            class="button button--ghost"
            type="button"
            data-testid="share-reset-result-close-top"
            @click="closeResetResult"
          >
            关闭
          </button>
        </div>

        <p class="muted">
          新安全码仅显示一次，请立即保存并告知访客。旧安全码及已通过验证的访客会话已失效。
        </p>

        <label class="field">
          <span>新安全码</span>
          <input
            :value="resetCodeResult.accessCode"
            readonly
            class="copy-dialog__search"
            data-testid="share-reset-code-value"
          />
        </label>

        <div class="copy-dialog__actions">
          <button
            type="button"
            class="button"
            data-testid="share-reset-result-close"
            @click="closeResetResult"
          >
            关闭
          </button>
          <button
            type="button"
            class="button button--primary"
            data-testid="share-reset-code-copy"
            @click="copyResetCode"
          >
            复制
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import ConfirmDialog from "@/components/ConfirmDialog.vue";
import ShareEditDialog from "@/components/ShareEditDialog.vue";
import { useFocusTrap } from "@/composables/useFocusTrap";
import { useLibrarySharesStore } from "@/stores/library-shares";
import { useToastStore } from "@/stores/toast";
import { ApiError, type LibraryShareItem } from "@/api/client";
import { copyTextToClipboard } from "@/utils/clipboard";

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
}>();

const librarySharesStore = useLibrarySharesStore();
const toastStore = useToastStore();

const loading = ref(false);
const editDialogOpen = ref(false);
const editingShare = ref<LibraryShareItem | null>(null);
const pendingDeleteShare = ref<LibraryShareItem | null>(null);
const pendingResetShare = ref<LibraryShareItem | null>(null);
const resettingShareId = ref<number | null>(null);
const resetCodeResult = ref<{ entryName: string; accessCode: string } | null>(null);
const dialogBackdropRef = ref<HTMLElement | null>(null);
const resetResultBackdropRef = ref<HTMLElement | null>(null);
const openRef = computed(() => props.open);
const resetResultOpenRef = computed(() => resetCodeResult.value !== null);

useFocusTrap(dialogBackdropRef, () => handleClose(), openRef);
useFocusTrap(resetResultBackdropRef, () => closeResetResult(), resetResultOpenRef);

const shares = computed(() => librarySharesStore.shares);

function formatStatus(share: LibraryShareItem): string {
  switch (share.status) {
    case "active":
      return "活跃";
    case "disabled":
      return "已停用";
    case "expired":
      return "已过期";
    case "invalid":
      return "源文件已删除";
    default:
      return share.status;
  }
}

function formatDate(isoString: string): string {
  if (!isoString) return "-";
  const date = new Date(isoString);
  return date.toLocaleDateString("zh-CN");
}

function buildShareUrl(token: string): string {
  const origin = window.location.origin;
  return `${origin}/share/${token}`;
}

async function handleCopy(share: LibraryShareItem) {
  const url = buildShareUrl(share.token);
  let text = `分享链接：${url}`;
  if (share.requiresAccessCode) {
    text += "\n安全码：（已隐藏，请从创建时保存的记录获取）";
  }
  text += `\n权限：${share.permission === "view" ? "仅查看" : "允许下载"}`;
  if (share.expiresAt) {
    text += `\n有效期：${formatDate(share.expiresAt)}`;
  } else {
    text += "\n有效期：永久";
  }

  const copied = await copyTextToClipboard(text);
  toastStore.push(copied ? "success" : "error", copied ? "已复制分享信息" : "复制失败，请手动复制");
}

function handleEdit(share: LibraryShareItem) {
  editingShare.value = share;
  editDialogOpen.value = true;
}

async function handleToggle(share: LibraryShareItem) {
  try {
    await librarySharesStore.update(share.id, { disabled: !share.disabled });
    toastStore.push("success", share.disabled ? "分享已启用" : "分享已停用");
  } catch (error) {
    toastStore.push("error", error instanceof ApiError ? error.message : "操作失败");
  }
}

function handleDelete(share: LibraryShareItem) {
  pendingDeleteShare.value = share;
}

async function confirmDeleteShare() {
  const share = pendingDeleteShare.value;
  if (!share) {
    return;
  }
  pendingDeleteShare.value = null;
  try {
    await librarySharesStore.remove(share.id);
    toastStore.push("success", "分享已删除");
  } catch (error) {
    toastStore.push("error", error instanceof ApiError ? error.message : "删除失败");
  }
}

function handleResetCode(share: LibraryShareItem) {
  if (resettingShareId.value !== null) {
    return;
  }
  if (!share.requiresAccessCode) {
    return;
  }
  pendingResetShare.value = share;
}

async function confirmResetCode() {
  const share = pendingResetShare.value;
  if (!share || resettingShareId.value !== null) {
    return;
  }
  pendingResetShare.value = null;
  resettingShareId.value = share.id;
  try {
    const result = await librarySharesStore.resetCode(share.id);
    resetCodeResult.value = {
      entryName: share.entryName,
      accessCode: result.accessCode,
    };
  } catch (error) {
    toastStore.push("error", error instanceof ApiError ? error.message : "重置安全码失败");
  } finally {
    resettingShareId.value = null;
  }
}

function closeResetResult() {
  resetCodeResult.value = null;
}

async function copyResetCode() {
  if (!resetCodeResult.value) {
    return;
  }
  const copied = await copyTextToClipboard(resetCodeResult.value.accessCode);
  toastStore.push(copied ? "success" : "error", copied ? "已复制新安全码" : "复制失败，请手动复制");
}

function handleUpdated() {
  toastStore.push("success", "分享已更新");
}

function handleClose() {
  emit("close");
}

async function loadShares() {
  loading.value = true;
  try {
    await librarySharesStore.load(true);
  } catch (error) {
    toastStore.push("error", error instanceof ApiError ? error.message : "加载分享列表失败");
  } finally {
    loading.value = false;
  }
}

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    loadShares();
  } else {
    pendingResetShare.value = null;
    pendingDeleteShare.value = null;
  }
});
</script>

<style scoped>
.copy-dialog--wide {
  max-width: 960px;
  width: 90vw;
}

.share-manage-dialog__empty {
  padding: 2rem;
  text-align: center;
}

.share-manage-dialog__list {
  overflow-x: auto;
  max-height: 60vh;
}

.share-manage-dialog__table {
  width: 100%;
  border-collapse: collapse;
}

.share-manage-dialog__table th,
.share-manage-dialog__table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--color-border);
}

.share-manage-dialog__table th {
  font-weight: 600;
  background: var(--color-background-soft);
  position: sticky;
  top: 0;
}

.share-manage-dialog__entry {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.share-manage-dialog__icon {
  font-size: 1.2rem;
}

.share-manage-dialog__status {
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.875rem;
  white-space: nowrap;
}

.share-manage-dialog__status--active {
  background: #e8f5e9;
  color: #2e7d32;
}

.share-manage-dialog__status--disabled,
.share-manage-dialog__status--expired,
.share-manage-dialog__status--invalid {
  background: #ffebee;
  color: #c62828;
}

.share-manage-dialog__actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.share-reset-result-backdrop {
  z-index: 5200;
}
</style>
