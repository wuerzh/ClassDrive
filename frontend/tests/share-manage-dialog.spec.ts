import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import ShareManageDialog from "@/components/ShareManageDialog.vue";
import { api, type LibraryShareItem, type LibraryShareMutationResult } from "@/api/client";
import { useToastStore } from "@/stores/toast";

function makeShare(overrides: Partial<LibraryShareItem> = {}): LibraryShareItem {
  return {
    id: 1,
    token: "tok-1",
    entryId: 10,
    entryName: "课堂资料.pdf",
    entryKind: "file",
    permission: "view",
    requiresAccessCode: true,
    expiresAt: "",
    disabled: false,
    status: "active",
    accessCount: 0,
    createdByName: "示例老师",
    createdAt: "2026-06-12T00:00:00Z",
    lastAccessedAt: "",
    ...overrides,
  };
}

async function mountDialog(shares: LibraryShareItem[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  vi.spyOn(api, "libraryShares").mockResolvedValue({ shares });
  const wrapper = mount(ShareManageDialog, {
    props: { open: false },
    global: {
      plugins: [pinia],
    },
  });
  await wrapper.setProps({ open: true });
  await flushPromises();
  return { wrapper, pinia };
}

describe("ShareManageDialog reset access code", () => {
  beforeEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("only shows the reset action for shares protected by an access code", async () => {
    const resetSpy = vi.spyOn(api, "resetLibraryShareCode");
    const { wrapper } = await mountDialog([
      makeShare({ id: 1, entryName: "有安全码.pdf", requiresAccessCode: true }),
      makeShare({ id: 2, entryName: "免安全码.pdf", requiresAccessCode: false }),
    ]);

    expect(wrapper.find('[data-testid="share-reset-code-1"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="share-reset-code-2"]').exists()).toBe(false);

    await wrapper.get('[data-testid="share-reset-code-1"]').trigger("click");
    const confirmDialog = wrapper.get('[data-testid="share-reset-code-dialog"]');
    expect(confirmDialog.text()).toContain("确认重置安全码");
    expect(wrapper.get('[data-testid="share-reset-code-message"]').text()).toContain("有安全码.pdf");
    expect(wrapper.get('[data-testid="share-reset-code-message"]').text()).toContain("旧安全码");

    await wrapper.get('[data-testid="share-reset-code-cancel"]').trigger("click");
    expect(wrapper.find('[data-testid="share-reset-code-dialog"]').exists()).toBe(false);
    expect(resetSpy).not.toHaveBeenCalled();
  });

  it("resets the access code once, shows it once with a copy action, and invalidates old sessions", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    let resolveReset!: (value: LibraryShareMutationResult) => void;
    const resetSpy = vi.spyOn(api, "resetLibraryShareCode").mockReturnValue(
      new Promise<LibraryShareMutationResult>((resolve) => {
        resolveReset = resolve;
      }),
    );
    const { wrapper, pinia } = await mountDialog([
      makeShare({ id: 1, entryName: "课堂资料.pdf", requiresAccessCode: true }),
    ]);
    const toastStore = useToastStore(pinia);

    await wrapper.get('[data-testid="share-reset-code-1"]').trigger("click");
    await wrapper.get('[data-testid="share-reset-code-confirm"]').trigger("click");

    expect(resetSpy).toHaveBeenCalledTimes(1);
    expect(resetSpy).toHaveBeenCalledWith(1);
    expect((wrapper.get('[data-testid="share-reset-code-1"]').element as HTMLButtonElement).disabled).toBe(true);
    expect(wrapper.find('[data-testid="share-reset-result-dialog"]').exists()).toBe(false);

    resolveReset({
      share: makeShare({ id: 1, entryName: "课堂资料.pdf", requiresAccessCode: true }),
      accessCode: "NEW567",
    });
    await flushPromises();

    const resultDialog = wrapper.get('[data-testid="share-reset-result-dialog"]');
    expect(resultDialog.text()).toContain("旧安全码及已通过验证的访客会话已失效");
    expect((wrapper.get('[data-testid="share-reset-code-value"]').element as HTMLInputElement).value).toBe("NEW567");
    expect((wrapper.get('[data-testid="share-reset-code-1"]').element as HTMLButtonElement).disabled).toBe(false);

    await wrapper.get('[data-testid="share-reset-code-copy"]').trigger("click");
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith("NEW567");
    expect(toastStore.items.at(-1)).toMatchObject({ tone: "success", text: "已复制新安全码" });

    await wrapper.get('[data-testid="share-reset-result-close"]').trigger("click");
    expect(wrapper.find('[data-testid="share-reset-result-dialog"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="share-reset-code-value"]').exists()).toBe(false);
    expect(resetSpy).toHaveBeenCalledTimes(1);
  });
});
