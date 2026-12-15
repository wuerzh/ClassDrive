import { onMounted, onUnmounted, watch, type Ref } from "vue";

/**
 * Focusable element selector matching all interactive elements.
 */
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/**
 * Tracks the open trap stack so nested dialogs only let the topmost
 * dialog react to Escape and Tab.
 */
const trapStack: symbol[] = [];

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => !element.hidden && element.getAttribute("aria-hidden") !== "true" && !element.closest("[hidden]"),
  );
}

function getInitialFocusElement(container: HTMLElement): HTMLElement | null {
  const focusables = getFocusableElements(container);
  const textEntry = focusables.find((element) =>
    element.matches(
      "input:not([type='checkbox']):not([type='radio']):not([type='file']), textarea",
    ),
  );
  if (textEntry) {
    return textEntry;
  }
  const selectEntry = focusables.find((element) => element.matches("select"));
  return selectEntry ?? focusables[0] ?? null;
}

function hasOpenPopup(): boolean {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return false;
  }
  const popups = Array.from(document.querySelectorAll<HTMLElement>(".classdrive-date-picker, .el-popper"));
  return popups.some((popup) => {
    if (popup.getAttribute("aria-hidden") === "true") {
      return false;
    }
    const style = window.getComputedStyle(popup);
    return style.display !== "none" && style.visibility !== "hidden";
  });
}

/**
 * Traps Tab/Shift+Tab focus within the referenced element and calls
 * `onEscape` when Escape is pressed.
 *
 * When `open` becomes true, focus is moved to the first form control in the
 * dialog (or the first focusable child), and the trap is pushed onto the
 * shared dialog stack. Only the topmost open trap handles Escape/Tab.
 * When `open` becomes false or the composable is unmounted, focus is
 * restored to the element that was active before the dialog opened.
 *
 * Escape is ignored while an Element Plus popup (such as a date picker) is
 * open so the popup can close first.
 *
 * @param elementRef - A Vue ref pointing to the dialog container element.
 * @param onEscape  - Callback invoked when Escape is pressed.
 * @param open      - Ref indicating whether the dialog is currently open.
 */
export function useFocusTrap(
  elementRef: Ref<HTMLElement | null>,
  onEscape: () => void,
  open: Ref<boolean>,
): void {
  const trapId = Symbol("focus-trap");
  let previousActiveElement: HTMLElement | null = null;

  function removeFromStack(): void {
    const index = trapStack.lastIndexOf(trapId);
    if (index >= 0) {
      trapStack.splice(index, 1);
    }
  }

  function isTopTrap(): boolean {
    return trapStack[trapStack.length - 1] === trapId;
  }

  function restoreFocus(): void {
    if (previousActiveElement && document.contains(previousActiveElement)) {
      previousActiveElement.focus();
    }
    previousActiveElement = null;
  }

  function focusInitialElement(): void {
    if (!open.value || !isTopTrap()) {
      return;
    }
    const element = elementRef.value;
    if (!element) {
      return;
    }
    const target = getInitialFocusElement(element);
    target?.focus();
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (!open.value || !elementRef.value || !isTopTrap()) {
      return;
    }

    if (event.key === "Escape") {
      if (hasOpenPopup()) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      onEscape();
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusables = getFocusableElements(elementRef.value);
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    const activeElement = document.activeElement;

    if (!(activeElement instanceof HTMLElement) || !elementRef.value.contains(activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
      return;
    }

    if (event.shiftKey) {
      if (activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    } else if (activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const cleanupKeydown = () => {
    document.removeEventListener("keydown", handleKeydown);
  };

  onMounted(() => {
    document.addEventListener("keydown", handleKeydown);
  });

  onUnmounted(() => {
    cleanupKeydown();
    removeFromStack();
    restoreFocus();
  });

  watch(
    open,
    (isOpen) => {
      if (isOpen) {
        previousActiveElement = document.activeElement as HTMLElement | null;
        if (!trapStack.includes(trapId)) {
          trapStack.push(trapId);
        }
        // Defer focus to next paint so the DOM has rendered the dialog
        requestAnimationFrame(focusInitialElement);
      } else {
        removeFromStack();
        restoreFocus();
      }
    },
    { immediate: true },
  );
}
