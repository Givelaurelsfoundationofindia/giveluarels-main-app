// Minimal shared registry so the Android hardware back button can close
// whichever MobileModal (bottom-sheet / confirmation dialog) is currently
// open, before falling back to page navigation - matches Phase 5's
// "Modal -> close modal first" rule. Every mobile modal already composes
// on MobileModal, so registering there covers MobileConfirmationDialog and
// every other modal usage for free, with no per-screen changes needed.
//
// A plain array works as the stack: MobileModal pushes its own onClose
// when it opens and removes it on close/unmount, so nested/stacked modals
// (rare, but MobileModal itself doesn't prevent it) close innermost-first.
const stack = [];

export function pushModalClose(onClose) {
  stack.push(onClose);
}

export function popModalClose(onClose) {
  const i = stack.lastIndexOf(onClose);
  if (i !== -1) stack.splice(i, 1);
}

// Called from App.js's backButton listener before it does anything else.
// Returns true if a modal was open and got closed (caller should stop -
// do not also navigate back), false if there was nothing to close.
export function closeTopModalIfAny() {
  const onClose = stack[stack.length - 1];
  if (!onClose) return false;
  onClose();
  return true;
}
