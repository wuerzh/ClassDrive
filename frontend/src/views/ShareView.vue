<template>
  <div class="share-view">
    <div v-if="!verified" class="share-view__verify">
      <div class="share-view__verify-card">
        <div class="share-view__brand">
          <img class="share-view__brand-logo" src="/logo.svg" alt="ClassDrive" />
          <div>
            <strong>ClassDrive</strong>
            <small>资料分享</small>
          </div>
        </div>
        <h1 class="share-view__title">访问分享</h1>

        <p v-if="shareLoading" class="muted share-view__loading-text">正在加载分享信息...</p>

        <div v-if="shareInfo" class="share-view__info">
          <div class="share-view__icon">
            <NavIcon :name="shareInfo.entryKind === 'dir' ? 'classes-files' : 'library'" />
          </div>
          <h2 class="share-view__entry-name">{{ shareInfo.entryName }}</h2>
          <p class="muted share-view__entry-permission">{{ permissionLabel }}</p>
        </div>

        <form v-if="shareInfo?.requiresAccessCode" class="share-view__form" @submit.prevent="handleVerify">
          <label class="field">
            <span>请输入安全码</span>
            <input
              v-model="accessCode"
              type="text"
              class="copy-dialog__search"
              placeholder="输入安全码以访问"
              data-testid="share-access-code-input"
              autofocus
              @input="verifyError = ''"
            />
          </label>

          <p v-if="verifyError" class="share-view__error">{{ verifyError }}</p>

          <button
            type="submit"
            class="button button--primary"
            :disabled="verifying || !accessCode.trim()"
            data-testid="share-verify-submit"
          >
            {{ verifying ? "验证中..." : "访问" }}
          </button>
        </form>

        <p v-if="loadError" class="share-view__error">{{ loadError }}</p>
      </div>
    </div>

    <div v-else class="share-view__content">
      <div class="share-view__header">
        <div class="share-view__breadcrumb">
          <button
            class="share-view__breadcrumb-btn"
            type="button"
            data-testid="share-breadcrumb-root"
            @click="navigateToPath('')"
          >
            {{ shareInfo?.entryName }}
          </button>
          <template v-for="crumb in breadcrumbs" :key="crumb.path">
            <span class="share-view__breadcrumb-sep">/</span>
            <button
              v-if="!crumb.isCurrent"
              class="share-view__breadcrumb-btn"
              type="button"
              :data-testid="`share-breadcrumb-${crumb.label}`"
              @click="navigateToPath(crumb.path)"
            >
              {{ crumb.label }}
            </button>
            <span v-else class="share-view__breadcrumb-current">
              {{ crumb.label }}
            </span>
          </template>
        </div>

        <div class="share-view__meta">
          <span class="share-view__permission">{{ permissionLabel }}</span>
        </div>
      </div>

      <div v-if="shareInfo?.entryKind === 'file' && currentPath === ''" class="share-view__file-preview">
        <div class="share-view__file-card">
          <div class="share-view__file-icon">
            <NavIcon name="library" />
          </div>
          <h2 class="share-view__file-name">{{ shareInfo.entryName }}</h2>
          <div class="share-view__file-actions">
            <a
              v-if="singleFilePreviewable"
              :href="filePreviewUrl"
              target="_blank"
              class="button button--primary"
              data-testid="share-file-preview"
            >
              预览文件
            </a>
            <a
              v-if="canDownload"
              :href="fileDownloadUrl"
              class="button"
              data-testid="share-file-download"
            >
              下载文件
            </a>
            <p v-if="!singleFilePreviewable" class="muted share-view__file-note" data-testid="share-file-preview-unavailable">
              {{ canDownload ? "该文件不支持在线预览，可下载后查看。" : "该文件不支持在线预览。" }}
            </p>
          </div>
        </div>
      </div>

      <div v-else class="share-view__directory">
        <div v-if="browseError" class="share-view__error-box">
          <p class="share-view__error">{{ browseError }}</p>
        </div>

        <div v-else-if="browsing" class="share-view__loading">
          <p class="muted">正在加载文件列表...</p>
        </div>

        <div v-else-if="items.length === 0" class="share-view__empty">
          <p class="muted">此文件夹为空</p>
        </div>

        <div v-else class="share-view__table-wrap">
        <table class="share-view__table" data-testid="share-items-table">
          <thead>
            <tr>
              <th>名称</th>
              <th>大小</th>
              <th>修改时间</th>
              <th v-if="canDownload">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item.id" :data-testid="`share-item-${item.id}`">
              <td>
                <button
                  v-if="item.kind === 'dir'"
                  class="share-view__item-btn"
                  type="button"
                  :data-testid="`share-open-${item.id}`"
                  @click="openDirectory(item)"
                >
                  <NavIcon name="classes-files" class="share-view__item-icon" />
                  <span>{{ item.name }}</span>
                </button>
                <a
                  v-else-if="isShareItemPreviewable(item)"
                  :href="item.previewUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="share-view__item-link"
                  :data-testid="`share-preview-${item.id}`"
                >
                  <NavIcon name="library" class="share-view__item-icon" />
                  <span>{{ item.name }}</span>
                </a>
                <span v-else class="share-view__item-static" :data-testid="`share-item-static-${item.id}`">
                  <NavIcon name="library" class="share-view__item-icon" />
                  <span>{{ item.name }}</span>
                </span>
              </td>
              <td>{{ item.kind === "dir" ? "-" : formatSize(item.size) }}</td>
              <td>{{ formatDate(item.updatedAt) }}</td>
              <td v-if="canDownload">
                <a
                  v-if="item.kind === 'file'"
                  :href="item.downloadUrl"
                  class="button button--sm"
                  :data-testid="`share-download-${item.id}`"
                  @click.stop
                >
                  下载
                </a>
                <a
                  v-else
                  :href="item.archiveUrl"
                  class="button button--sm"
                  :data-testid="`share-archive-${item.id}`"
                  @click.stop
                >
                  打包下载
                </a>
              </td>
            </tr>
          </tbody>
        </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import NavIcon from "@/components/NavIcon.vue";
import { api, ApiError, shareFilePreviewUrl, shareFileDownloadUrl, type ShareFileItem, type ShareInfo } from "@/api/client";
import { isFilePreviewable } from "@/utils/file-preview";

const route = useRoute();
const token = computed(() => String(route.params.token || ""));

const shareInfo = ref<ShareInfo | null>(null);
const shareLoading = ref(true);
const verified = ref(false);
const accessCode = ref("");
const verifying = ref(false);
const verifyError = ref("");
const loadError = ref("");

const currentPath = ref("");
const items = ref<ShareFileItem[]>([]);
const browsing = ref(false);
const browseError = ref("");
let browseRequestToken = 0;
let shareInfoRequestToken = 0;

const permissionLabel = computed(() => {
  if (!shareInfo.value) return "";
  return shareInfo.value.permission === "view" ? "仅查看" : "允许下载";
});

const canDownload = computed(() => shareInfo.value?.permission === "download");

const breadcrumbs = computed(() => {
  if (!currentPath.value) return [];
  const segments = currentPath.value.split("/").filter(Boolean);
  return segments.map((segment, index) => {
    const path = "/" + segments.slice(0, index + 1).join("/");
    return {
      label: segment,
      path,
      isCurrent: index === segments.length - 1,
    };
  });
});

const filePreviewUrl = computed(() => {
  if (!shareInfo.value || shareInfo.value.entryKind !== "file") return "";
  return shareFilePreviewUrl(token.value, shareInfo.value.entryId);
});

const fileDownloadUrl = computed(() => {
  if (!shareInfo.value || shareInfo.value.entryKind !== "file") return "";
  return shareFileDownloadUrl(token.value, shareInfo.value.entryId);
});

const singleFilePreviewable = computed(() => {
  if (!shareInfo.value || shareInfo.value.entryKind !== "file") return false;
  return isFilePreviewable({ kind: "file", name: shareInfo.value.entryName });
});

function isShareItemPreviewable(item: ShareFileItem) {
  return item.kind === "file" && isFilePreviewable({ kind: "file", name: item.name, mimeType: item.mimeType });
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function formatDate(isoString: string): string {
  if (!isoString) return "-";
  const date = new Date(isoString);
  return date.toLocaleDateString("zh-CN");
}

async function loadShareInfo() {
  const requestToken = ++shareInfoRequestToken;
  shareLoading.value = true;
  loadError.value = "";
  try {
    const response = await api.shareInfo(token.value);
    if (requestToken !== shareInfoRequestToken) {
      return;
    }
    shareInfo.value = response.info;

    if (!shareInfo.value.requiresAccessCode) {
      verified.value = true;
      if (shareInfo.value.entryKind === "dir") {
        await browse("");
      }
    }
  } catch (error) {
    if (requestToken !== shareInfoRequestToken) {
      return;
    }
    loadError.value = error instanceof ApiError ? error.message : "加载分享信息失败";
  } finally {
    if (requestToken === shareInfoRequestToken) {
      shareLoading.value = false;
    }
  }
}

async function handleVerify() {
  if (verifying.value) {
    return;
  }
  verifyError.value = "";
  verifying.value = true;
  try {
    await api.verifyShareAccessCode(token.value, accessCode.value.trim());
    verified.value = true;
    if (shareInfo.value?.entryKind === "dir") {
      await browse("");
    }
  } catch (error) {
    verifyError.value = error instanceof ApiError ? error.message : "安全码验证失败";
  } finally {
    verifying.value = false;
  }
}

async function browse(path: string) {
  const requestToken = ++browseRequestToken;
  browsing.value = true;
  browseError.value = "";
  try {
    const response = await api.shareBrowse(token.value, path);
    if (requestToken !== browseRequestToken) {
      return;
    }
    items.value = response.items;
    currentPath.value = response.path;
  } catch (error) {
    if (requestToken !== browseRequestToken) {
      return;
    }
    browseError.value = error instanceof ApiError ? error.message : "加载文件夹失败";
  } finally {
    if (requestToken === browseRequestToken) {
      browsing.value = false;
    }
  }
}

function navigateToPath(path: string) {
  void browse(path);
}

function openDirectory(item: ShareFileItem) {
  const newPath = currentPath.value ? `${currentPath.value}/${item.name}` : `/${item.name}`;
  browse(newPath);
}

onMounted(() => {
  loadShareInfo();
});
</script>

<style scoped>
.share-view {
  min-height: 100vh;
  background:
    radial-gradient(820px 420px at 8% -6%, rgba(59, 130, 246, 0.12), transparent 62%),
    radial-gradient(700px 380px at 100% 0%, rgba(20, 184, 166, 0.1), transparent 60%),
    var(--bg-canvas);
  color: var(--text-primary);
}

.share-view__verify {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 2rem 1rem;
}

.share-view__verify-card {
  width: min(480px, 100%);
  padding: 32px;
  background: var(--modal-surface);
  border: 1px solid var(--border-soft);
  border-radius: 28px;
  box-shadow: 0 28px 70px rgba(15, 23, 42, 0.14);
}

.share-view__brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 14px;
}

.share-view__brand-logo {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  box-shadow: 0 12px 24px rgba(15, 76, 129, 0.2);
}

.share-view__brand strong {
  display: block;
  font-size: 1.05rem;
  letter-spacing: -0.02em;
}

.share-view__brand small {
  display: block;
  color: var(--text-muted);
  font-size: 0.76rem;
}

.share-view__title {
  margin: 0 0 18px;
  font-size: 1.3rem;
  text-align: center;
  color: var(--text-primary);
}

.share-view__info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-bottom: 22px;
  padding: 22px 18px;
  background: var(--bg-subtle);
  border: 1px solid var(--border-soft);
  border-radius: 20px;
}

.share-view__icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(29, 78, 216, 0.14), rgba(15, 118, 110, 0.14));
  color: var(--accent-primary);
}

.share-view__icon :deep(.nav-icon) {
  width: 32px;
  height: 32px;
}

.share-view__entry-name {
  margin: 4px 0 0;
  font-size: 1.2rem;
  text-align: center;
  word-break: break-word;
}

.share-view__entry-permission {
  margin: 0;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--bg-muted);
  font-size: 0.78rem;
  font-weight: 600;
}

.share-view__form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.share-view__form .copy-dialog__search {
  min-height: 44px;
  border-radius: 14px;
  padding: 10px 12px;
}

.share-view__form .button {
  min-height: 42px;
  border-radius: 14px;
}

.share-view__error {
  color: var(--danger);
  margin: 0;
  text-align: center;
}

.share-view__error-box {
  padding: 12px 14px;
  background: color-mix(in srgb, var(--danger) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--danger) 24%, transparent);
  color: var(--danger);
  border-radius: 12px;
  margin-bottom: 16px;
}

.share-view__content {
  max-width: 1080px;
  margin: 0 auto;
  padding: 28px 24px 48px;
}

.share-view__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 18px;
  padding: 14px 18px;
  background: var(--bg-surface);
  border: 1px solid var(--border-soft);
  border-radius: 18px;
  box-shadow: var(--shadow-card);
}

.share-view__breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.share-view__breadcrumb-btn {
  background: transparent;
  border: none;
  color: var(--accent-primary);
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 8px;
  transition: background-color 0.16s ease;
}

.share-view__breadcrumb-btn:hover {
  background: color-mix(in srgb, var(--accent-primary) 9%, transparent);
}

.share-view__breadcrumb-sep {
  color: var(--text-muted);
}

.share-view__breadcrumb-current {
  color: var(--text-primary);
  font-weight: 700;
  padding: 4px 8px;
}

.share-view__meta {
  display: flex;
  gap: 1rem;
}

.share-view__permission {
  padding: 4px 12px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent-primary) 10%, transparent);
  color: var(--accent-primary);
  font-size: 0.8rem;
  font-weight: 700;
  white-space: nowrap;
}

.share-view__file-preview {
  margin-top: 8px;
}

.share-view__file-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  padding: clamp(32px, 6vw, 64px) 24px;
  background: var(--bg-surface);
  border: 1px solid var(--border-soft);
  border-radius: 28px;
  box-shadow: var(--shadow-card);
}

.share-view__file-icon {
  display: grid;
  place-items: center;
  width: 92px;
  height: 92px;
  border-radius: 28px;
  background: linear-gradient(135deg, rgba(29, 78, 216, 0.14), rgba(15, 118, 110, 0.16));
  color: var(--accent-primary);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.share-view__file-icon :deep(.nav-icon) {
  width: 46px;
  height: 46px;
}

.share-view__file-name {
  margin: 0;
  font-size: 1.45rem;
  letter-spacing: -0.02em;
  text-align: center;
  word-break: break-word;
}

.share-view__file-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}

.share-view__file-actions .button {
  min-width: 120px;
  min-height: 40px;
  border-radius: 12px;
}

.share-view__file-note {
  flex: 1 1 100%;
  margin: 0;
  text-align: center;
}

.share-view__directory {
  margin-top: 8px;
}

.share-view__loading-text {
  margin: 0 0 18px;
  text-align: center;
}

.share-view__loading {
  padding: 48px 24px;
  text-align: center;
  background: var(--bg-surface);
  border: 1px dashed var(--border-soft);
  border-radius: 20px;
}

.share-view__loading p {
  margin: 0;
}

.share-view__table-wrap {
  width: 100%;
  min-width: 0;
  overflow-x: auto;
}

.share-view__empty {
  padding: 48px 24px;
  text-align: center;
  background: var(--bg-surface);
  border: 1px dashed var(--border-soft);
  border-radius: 20px;
}

.share-view__table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  background: var(--bg-surface);
  border: 1px solid var(--border-soft);
  border-radius: 18px;
  overflow: hidden;
  box-shadow: var(--shadow-card);
}

.share-view__table th,
.share-view__table td {
  padding: 12px 16px;
  text-align: left;
  border-bottom: 1px solid var(--border-soft);
}

.share-view__table tbody tr:last-child td {
  border-bottom: none;
}

.share-view__table tbody tr {
  transition: background-color 0.16s ease;
}

.share-view__table tbody tr:hover {
  background: color-mix(in srgb, var(--accent-primary) 5%, transparent);
}

.share-view__table th {
  font-weight: 650;
  color: var(--text-secondary);
  background: var(--bg-subtle);
  white-space: nowrap;
}

.share-view__table td:first-child {
  overflow-wrap: anywhere;
}

.share-view__table td:last-child {
  white-space: nowrap;
}

.share-view__item-btn,
.share-view__item-link {
  display: inline-flex;
  align-items: flex-start;
  gap: 8px;
  max-width: 100%;
  min-width: 0;
  background: none;
  border: none;
  color: var(--accent-primary);
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 600;
  text-align: left;
  text-decoration: none;
  padding: 0;
}

.share-view__item-btn > span,
.share-view__item-link > span {
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.share-view__item-static {
  display: inline-flex;
  align-items: flex-start;
  gap: 8px;
  max-width: 100%;
  min-width: 0;
  color: var(--text-primary);
  font-size: 0.95rem;
  font-weight: 600;
  padding: 0;
}

.share-view__item-static > span {
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.share-view__item-btn:hover,
.share-view__item-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.share-view__item-icon {
  width: 17px;
  height: 17px;
  flex: 0 0 auto;
}

@media (max-width: 640px) {
  .share-view__content {
    padding: 16px 12px 32px;
  }

  .share-view__header {
    flex-direction: column;
    align-items: flex-start;
  }

  .share-view__breadcrumb {
    min-width: 0;
    max-width: 100%;
  }

  .share-view__table th:nth-child(2),
  .share-view__table td:nth-child(2),
  .share-view__table th:nth-child(3),
  .share-view__table td:nth-child(3) {
    display: none;
  }

  .share-view__table th,
  .share-view__table td {
    padding: 10px 12px;
  }
}
</style>
