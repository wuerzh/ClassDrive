import { mount, flushPromises } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import CommandPalette from "@/components/CommandPalette.vue";
import { useAuthStore } from "@/stores/auth";

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: { template: "<div>home</div>" } },
      { path: "/files/library", component: { template: "<div>library</div>" } },
      { path: "/files/public", component: { template: "<div>public</div>" } },
      { path: "/classes", component: { template: "<div>classes</div>" } },
      { path: "/assignments", component: { template: "<div>assignments</div>" } },
      { path: "/settings", component: { template: "<div>settings</div>" } },
      { path: "/settings/logs", component: { template: "<div>logs</div>" } },
    ],
  });
}

describe("CommandPalette", () => {
  it("opens with Ctrl+K, filters commands and navigates on selection", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const authStore = useAuthStore(pinia);
    authStore.user = {
      id: 1,
      username: "admin",
      displayName: "示例老师",
      role: "owner",
    };
    authStore.initialized = true;

    const router = createTestRouter();
    await router.push("/");
    await router.isReady();

    const wrapper = mount(CommandPalette, {
      global: {
        plugins: [pinia, router],
      },
      attachTo: document.body,
    });

    expect(wrapper.find('[data-testid="command-palette"]').exists()).toBe(false);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
    await flushPromises();
    expect(wrapper.find('[data-testid="command-palette"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="command-palette-item-library"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="command-palette-item-audit-logs"]').exists()).toBe(true);

    await wrapper.get('[data-testid="command-palette-input"]').setValue("日志");
    expect(wrapper.find('[data-testid="command-palette-item-audit-logs"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="command-palette-item-library"]').exists()).toBe(false);

    await wrapper.get('[data-testid="command-palette-item-audit-logs"]').trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/settings/logs");
    expect(wrapper.find('[data-testid="command-palette"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("supports keyboard navigation and escaping the palette", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const authStore = useAuthStore(pinia);
    authStore.user = {
      id: 1,
      username: "admin",
      displayName: "示例老师",
      role: "owner",
    };
    authStore.initialized = true;

    const router = createTestRouter();
    await router.push("/");
    await router.isReady();

    const wrapper = mount(CommandPalette, {
      global: {
        plugins: [pinia, router],
      },
      attachTo: document.body,
    });

    window.dispatchEvent(new CustomEvent("classdrive:open-command-palette"));
    await flushPromises();
    const input = wrapper.get('[data-testid="command-palette-input"]');
    await input.trigger("keydown", { key: "ArrowDown" });
    await input.trigger("keydown", { key: "Enter" });
    await flushPromises();

    expect(router.currentRoute.value.fullPath).toBe("/files/public");

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }));
    await flushPromises();
    expect(wrapper.find('[data-testid="command-palette"]').exists()).toBe(true);
    await wrapper.get('[data-testid="command-palette-input"]').trigger("keydown", { key: "Escape" });
    expect(wrapper.find('[data-testid="command-palette"]').exists()).toBe(false);
    wrapper.unmount();
  });
});
