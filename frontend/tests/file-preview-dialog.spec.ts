import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import FilePreviewDialog from "@/components/FilePreviewDialog.vue";

const previewItem = {
  id: 1,
  name: "课堂示例.pdf",
  kind: "file" as const,
  previewUrl: "/api/files/1/preview",
  downloadUrl: "/api/files/1/download",
};

describe("FilePreviewDialog", () => {
  it("toggles a maximized preview layout from the dialog header", async () => {
    const wrapper = mount(FilePreviewDialog, {
      props: {
        item: previewItem,
        kind: "pdf",
        loading: false,
        errorText: "",
        textContent: "",
        canEdit: false,
      },
    });

    const dialog = wrapper.get('[data-testid="file-preview-surface"]');
    const maximizeButton = wrapper.get('[data-testid="file-preview-maximize"]');

    expect(maximizeButton.text()).toContain("最大化");
    expect(dialog.classes()).not.toContain("preview-dialog--maximized");

    await maximizeButton.trigger("click");

    expect(maximizeButton.text()).toContain("还原");
    expect(dialog.classes()).toContain("preview-dialog--maximized");

    await maximizeButton.trigger("click");

    expect(maximizeButton.text()).toContain("最大化");
    expect(dialog.classes()).not.toContain("preview-dialog--maximized");
  });

  it("shows a download fallback when the browser cannot play a video and resets for the next item", async () => {
    const videoItem = {
      id: 2,
      name: "课堂录像.mp4",
      kind: "file" as const,
      previewUrl: "/api/files/2/preview",
      downloadUrl: "/api/files/2/download",
      mimeType: "video/mp4",
    };
    const wrapper = mount(FilePreviewDialog, {
      props: {
        item: videoItem,
        kind: "video",
        loading: false,
        errorText: "",
        textContent: "",
        canEdit: false,
      },
    });

    const video = wrapper.get('[data-testid="file-preview-video"]');
    expect(video.attributes("src")).toBe("/api/files/2/preview");
    expect(video.attributes("preload")).toBe("metadata");

    await video.trigger("error");
    expect(wrapper.find('[data-testid="file-preview-video"]').exists()).toBe(false);
    const fallback = wrapper.get('[data-testid="file-preview-media-error"]');
    expect(fallback.text()).toContain("当前浏览器无法加载或播放该视频");
    expect(fallback.get("a").attributes("href")).toBe("/api/files/2/download");

    await wrapper.setProps({
      item: {
        ...videoItem,
        id: 3,
        name: "另一段.mp4",
        previewUrl: "/api/files/3/preview",
        downloadUrl: "/api/files/3/download",
      },
    });
    expect(wrapper.find('[data-testid="file-preview-media-error"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="file-preview-video"]').attributes("src")).toBe("/api/files/3/preview");
  });

  it("shows a download fallback for audio failures and resets after closing and reopening", async () => {
    const audioItem = {
      id: 4,
      name: "课堂录音.mp3",
      kind: "file" as const,
      previewUrl: "/api/files/4/preview",
      downloadUrl: "/api/files/4/download",
      mimeType: "audio/mpeg",
    };
    const wrapper = mount(FilePreviewDialog, {
      props: {
        item: audioItem,
        kind: "audio",
        loading: false,
        errorText: "",
        textContent: "",
        canEdit: false,
      },
    });

    const audio = wrapper.get('[data-testid="file-preview-audio"]');
    expect(audio.attributes("preload")).toBe("metadata");
    await audio.trigger("error");
    const fallback = wrapper.get('[data-testid="file-preview-media-error"]');
    expect(fallback.text()).toContain("当前浏览器无法加载或播放该音频");
    expect(fallback.get("a").attributes("href")).toBe("/api/files/4/download");

    await wrapper.setProps({ item: null });
    await wrapper.setProps({ item: audioItem });

    expect(wrapper.find('[data-testid="file-preview-media-error"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="file-preview-audio"]').attributes("src")).toBe("/api/files/4/preview");
  });
});
