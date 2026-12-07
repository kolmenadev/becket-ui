import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
  type SyntheticEvent,
  type Ref,
  type RefObject,
} from 'react';
import { warnDeprecated } from './deprecate';

type NativeDialogOptions = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Composed title is in the tree (skip waiting on DialogTitle mount). */
  titlePresent?: boolean;
  /** Composed body has content (skip waiting on DialogBody mount). */
  descriptionPresent?: boolean;
};

export function useNativeDialog(
  dialogRef: RefObject<HTMLDialogElement | null>,
  {
    open,
    defaultOpen = false,
    onOpenChange,
    titlePresent = false,
    descriptionPresent = false,
  }: NativeDialogOptions,
) {
  const isControlled = open !== undefined;
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const isOpen = isControlled ? Boolean(open) : uncontrolled;
  const titleId = useId();
  const descriptionId = useId();
  const [slots, setSlots] = useState({ title: false, description: false });

  const registerTitle = useCallback((present: boolean) => {
    setSlots((prev) => (prev.title === present ? prev : { ...prev, title: present }));
  }, []);

  const registerDescription = useCallback((present: boolean) => {
    setSlots((prev) => (prev.description === present ? prev : { ...prev, description: present }));
  }, []);

  const closingFromProps = useRef(false);
  // style-check keep: read after a timeout, when the render that follows a veto has already run; a closure would hold the stale value. Synced in a layout effect, not in render, so a discarded render can't leave it wrong.
  const isOpenRef = useRef(isOpen);
  useLayoutEffect(() => {
    isOpenRef.current = isOpen;
  });

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolled(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (!isOpen) {
      if (el.open) {
        // Only an open dialog fires `close`; setting this on a closed one would swallow the next real close.
        closingFromProps.current = true;
        el.close();
      }
      return;
    }

    if (!el.open) {
      if (typeof el.showModal === 'function') {
        el.showModal();
      } else {
        el.setAttribute('open', '');
      }
    }

    const focusInitial = () => {
      if (!el.open && !el.hasAttribute('open')) return;
      // An alertdialog starts on its least destructive action. A dialog starts where the form does (APG Dialog, Modal): the
      // autofocus element, else the first tabbable element outside the footer and the close button, else the dialog itself.
      // React's `autoFocus` prop sets no attribute and runs while the dialog is closed, so only `autofocus` and the marker are found.
      (
        el.querySelector<HTMLElement>('[data-becket-initial-focus]') ??
        (el.getAttribute('role') === 'alertdialog'
          ? el.querySelector<HTMLElement>('[data-becket-dialog-footer] button:not(:disabled)')
          : (el.querySelector<HTMLElement>('[autofocus]') ??
            [
              ...el.querySelectorAll<HTMLElement>(
                'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), summary, [contenteditable]:not([contenteditable="false"]), [tabindex]:not(:disabled)',
              ),
            ].find(
              // checkVisibility skips display:none, visibility:hidden and a closed <details>; jsdom lacks it, so there a candidate counts as visible.
              (candidate) =>
                !candidate.matches('[tabindex^="-"]') &&
                !candidate.closest(
                  '[data-becket-dialog-footer], [data-becket-dialog-close], [hidden], [inert]',
                ) && candidate.checkVisibility?.({ visibilityProperty: true }) !== false,
            ))) ??
        el
      ).focus();
    };

    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(focusInitial);
    });
    return () => cancelAnimationFrame(frame);
  }, [dialogRef, isOpen]);

  const labelledBy = titlePresent || slots.title ? titleId : undefined;
  const describedBy = descriptionPresent || slots.description ? descriptionId : undefined;

  return {
    isOpen,
    setOpen,
    handleNativeClose: () => {
      if (closingFromProps.current) {
        closingFromProps.current = false;
        return;
      }
      setOpen(false);
      if (!isControlled) return;
      // Chromium makes a second Escape without user activity non-cancelable, so the browser closed the dialog
      // anyway; a parent that kept `open` true gets it back, or the DOM and the prop disagree.
      setTimeout(() => {
        if (isOpenRef.current && dialogRef.current && !dialogRef.current.open)
          dialogRef.current.showModal();
      });
    },
    handleCancel: (event: SyntheticEvent<HTMLDialogElement>) => {
      // A consumer onCancel that closed the dialog itself: its `close` event reports it, once.
      if (event.defaultPrevented || !event.currentTarget.open) return;
      // The browser would close the dialog itself; state closes it instead, so a controlled parent can veto.
      event.preventDefault();
      // Not cancelable: the browser closes the dialog anyway and its `close` event reports it.
      if (!event.cancelable) return;
      setOpen(false);
      if (!isControlled) return;
      setTimeout(() => {
        if (isOpenRef.current)
          warnDeprecated(
            'dialog-escape-controlled',
            'Controlled Dialog/Drawer: update `open` in `onOpenChange`; Escape no longer closes on its own.',
          );
      });
    },
    titleId,
    descriptionId,
    labelledBy,
    describedBy,
    registerTitle,
    registerDescription,
  };
}

export function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') {
    ref(value);
    return;
  }
  if (ref) {
    (ref as MutableRefObject<T | null>).current = value;
  }
}
