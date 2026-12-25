const INTERACTIVE_SELECTOR =
  'button, a[href], summary, input, select, textarea, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

export function isInteractiveElement(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest(INTERACTIVE_SELECTOR) !== null;
}
