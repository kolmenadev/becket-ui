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

export function useNativeDialog(
  dialogRef: RefObject<HTMLDialogElement | null>,
  {
    open,
    defaultOpen = false,
    onOpenChange,
    titlePresent = false,
    descriptionPresent = false,
    isNamedByProps = false,
  }: {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Composed title is in the tree (skip waiting on DialogTitle mount). */
    titlePresent?: boolean;
    /** Composed body has content (skip waiting on DialogBody mount). */
    descriptionPresent?: boolean;
    isNamedByProps?: boolean;
  },
) {
  const isControlled = open !== undefined;
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const isOpen = isControlled ? Boolean(open) : uncontrolled;
  const titleID = useId();
  const descriptionID = useId();
  const descriptionPartID = useId();
  const [slots, setSlots] = useState({ title: false, description: false, descriptionPart: false });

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

    // style-check keep: the id is read by the cleanup below, after this call returns; inlined, there'd be nothing to cancel.
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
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
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [dialogRef, isOpen]);

  // style-check keep: reads the rendered DOM and writes to the console, both outside React.
  useEffect(() => {
    if (!isOpen || isNamedByProps) return;
    // Read the DOM, not `labelledBy`: DialogTitle registers in a layout effect, so this first effect still sees the old state.
    if (dialogRef.current?.querySelector(`[id="${titleID}"]`)) return;
    warnDeprecated(
      'dialog-name',
      'Dialog/Drawer has no accessible name. Pass `title`, `aria-label` or `aria-labelledby`, or render a `DialogTitle`/`DrawerTitle`.',
    );
  }, [dialogRef, isOpen, isNamedByProps, titleID]);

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
    titleID,
    descriptionID,
    descriptionPartID,
    labelledBy: titlePresent || slots.title ? titleID : undefined,
    // A description part wins over the body, which describes the dialog only until 1.0 (MAV-355).
    describedBy: slots.descriptionPart
      ? descriptionPartID
      : descriptionPresent || slots.description
        ? descriptionID
        : undefined,
    registerTitle: useCallback((present: boolean) => {
      setSlots((prev) => (prev.title === present ? prev : { ...prev, title: present }));
    }, []),
    registerDescription: useCallback((present: boolean) => {
      setSlots((prev) => (prev.description === present ? prev : { ...prev, description: present }));
    }, []),
    registerDescriptionPart: useCallback((present: boolean) => {
      setSlots((prev) =>
        prev.descriptionPart === present ? prev : { ...prev, descriptionPart: present },
      );
    }, []),
  };
}

export function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') {
    ref(value);
    return;
  }
  if (ref) {
    // as: a RefObject's current is read-only in the types; a ref object passed in by the consumer is writable.
    (ref as MutableRefObject<T | null>).current = value;
  }
}
