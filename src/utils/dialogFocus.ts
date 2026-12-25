import type { Attachment } from 'svelte/attachments';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export const dialogFocus: Attachment<HTMLElement> = (node) => {
  const previouslyFocused =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const getFocusable = (): HTMLElement[] =>
    [...node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
      (element) => element.tabIndex !== -1,
    );

  const initial = node.querySelector<HTMLElement>('[data-autofocus]') ?? getFocusable()[0] ?? node;
  initial.focus({ preventScroll: true });

  const handleKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Tab') return;

    const focusable = getFocusable();
    if (focusable.length === 0) {
      event.preventDefault();
      node.focus({ preventScroll: true });
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    const inside = active instanceof Node && node.contains(active);

    if (event.shiftKey && (!inside || active === first || active === node)) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && (!inside || active === last)) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  };

  node.addEventListener('keydown', handleKeydown);

  return () => {
    node.removeEventListener('keydown', handleKeydown);
    if (
      previouslyFocused &&
      previouslyFocused !== document.body &&
      previouslyFocused.isConnected &&
      previouslyFocused.closest('[inert]') === null
    ) {
      previouslyFocused.focus({ preventScroll: true });
    }
  };
};
