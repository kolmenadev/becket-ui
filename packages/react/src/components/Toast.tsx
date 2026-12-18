'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { toast as toastRecipe } from '@becket-ui/tokens/recipes';

import { Alert, type AlertStatus } from './Alert';

/** @public */
export type ToastOptions = {
  /** Default `info`. `danger` toasts are announced assertively and stay until dismissed. */
  status?: AlertStatus;
  title?: ReactNode;
  description?: ReactNode;
  /** One button or link, e.g. `<Button size="sm">Undo</Button>`. */
  action?: ReactNode;
  /**
   * Milliseconds before the toast closes itself; `null` keeps it until dismissed. Defaults to the
   * provider's `duration`, or `null` for `danger` and for a toast with an `action`, which a keyboard
   * user may not reach in time (WCAG 2.2.1). The countdown pauses while the pointer or focus is on
   * any toast.
   */
  duration?: number | null;
  /** Showing a toast with an id that is already on screen replaces it. */
  id?: string;
};

/** @public */
export type ToastAPI = {
  /** Shows a toast and returns its id. Never moves focus. */
  show: (toast: ToastOptions) => string;
  dismiss: (id: string) => void;
};

/** @public */
export type ToastProviderProps = {
  children?: ReactNode;
  /** Name of the notifications region landmark. Default "Notifications". Defaults are English. */
  label?: string;
  /** Default auto-dismiss time in milliseconds. Default 5000. */
  duration?: number;
  /** Accessible name of each toast's dismiss button. Default "Dismiss notification". Defaults are English. */
  dismissLabel?: string;
};

const ToastContext = createContext<ToastAPI | null>(null);

/**
 * Wrap the app once so `useToast().show()` can show brief messages that disappear; for a message that must stay, use Alert.
 * @public
 */
export function ToastProvider({
  children,
  label = 'Notifications',
  duration = 5000,
  dismissLabel = 'Dismiss notification',
}: ToastProviderProps) {
  const [toasts, setToasts] = useState<(ToastOptions & { id: string; version: number })[]>([]);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const count = useRef(0);
  // Where focus was before it entered the region, so a dismissed toast can give it back.
  const returnFocus = useRef<HTMLElement | null>(null);
  const region = useRef<HTMLElement>(null);
  // While a modal dialog is open, everything outside it is inert, the top layer included: a toast
  // there would be neither announced nor reachable. So the region renders inside the open modal.
  const [modal, setModal] = useState<Element | null>(null);
  // style-check keep: called on show and by the toggle and close listeners below.
  const followModal = useCallback(() => {
    // A nested modal opens from inside the one under it, so the last one in the document is on top.
    setModal([...document.querySelectorAll('dialog:modal')].at(-1) ?? null);
  }, []);
  // Neither event bubbles, so listen in the capture phase. `close` is for browsers that fire no
  // toggle event on a dialog.
  // style-check keep: dialogs open and close outside React.
  useEffect(() => {
    document.addEventListener('toggle', followModal, true);
    document.addEventListener('close', followModal, true);
    return () => {
      document.removeEventListener('toggle', followModal, true);
      document.removeEventListener('close', followModal, true);
    };
  }, [followModal]);
  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);
  const show = useCallback(
    (toast: ToastOptions) => {
      followModal();
      count.current += 1;
      const id = toast.id ?? `toast-${count.current}`;
      // The version is new on every show, so a replacement restarts its timer with its own duration.
      // It keeps its place in the list: moving its <li> would drop the focus that is inside it.
      setToasts((current) => {
        const next = { ...toast, id, version: count.current };
        return current.some((each) => each.id === id)
          ? current.map((each) => (each.id === id ? next : each))
          : [...current, next];
      });
      return id;
    },
    [followModal],
  );
  // Removing the focused node drops focus to the page, and browsers don't all fire blur then, which
  // would leave hasFocus set and every toast paused. After each commit, if the focus the region had
  // was dropped to the page, give it back. A replacement that keeps the node mounted keeps focus,
  // and so does a consumer that moved focus elsewhere itself.
  // style-check keep: the focused node is in the DOM, outside React, and its removal fires no event.
  useEffect(() => {
    if (!hasFocus || region.current?.contains(document.activeElement)) return;
    // focus() does nothing on an element that is gone, disabled or hidden; then just leave.
    if (!document.activeElement || document.activeElement === document.body)
      returnFocus.current?.focus();
    setHasFocus(false);
  });
  const styles = toastRecipe();
  // Both lists are live regions from the first render: a region added together with its message
  // isn't announced. That is also why the region moves into a modal when it opens, not when a toast
  // shows. Assertive and polite can't share one list, because a live region's politeness can't
  // change per message.
  // style-check keep: the same region renders in place, or inside the open modal.
  const notifications = (
    <section
      ref={region}
      aria-label={label}
      className={styles.region}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          returnFocus.current =
            event.relatedTarget instanceof HTMLElement ? event.relatedTarget : null;
        setHasFocus(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
      }}
    >
      {/* as const: aria-live only takes these two literals. */}
      {(['assertive', 'polite'] as const).map((politeness) => (
        <ol key={politeness} aria-live={politeness} className={styles.list}>
          {toasts
            .filter((toast) => (toast.status === 'danger') === (politeness === 'assertive'))
            .map((toast) => (
              <li key={toast.id} className={styles.item}>
                <ToastTimer
                  key={toast.version}
                  id={toast.id}
                  duration={
                    toast.duration !== undefined
                      ? toast.duration
                      : toast.status === 'danger' || toast.action
                        ? null
                        : duration
                  }
                  isPaused={isHovered || hasFocus}
                  onExpire={dismiss}
                />
                <Alert
                  role="none"
                  status={toast.status}
                  title={toast.title}
                  actions={toast.action}
                  labels={{ dismiss: dismissLabel }}
                  onDismiss={() => dismiss(toast.id)}
                >
                  {toast.description}
                </Alert>
              </li>
            ))}
        </ol>
      ))}
    </section>
  );

  return (
    <ToastContext.Provider value={useMemo(() => ({ show, dismiss }), [show, dismiss])}>
      {children}
      {modal ? createPortal(notifications, modal) : notifications}
    </ToastContext.Provider>
  );
}

// style-check keep: each toast needs its own timer hook, and hooks can't run inside a loop.
function ToastTimer({
  id,
  duration,
  isPaused,
  onExpire,
}: {
  id: string;
  duration: number | null;
  isPaused: boolean;
  onExpire: (id: string) => void;
}) {
  const remaining = useRef(duration);
  // style-check keep: a timer is outside React; pausing keeps the time left for the next start.
  useEffect(() => {
    if (isPaused || remaining.current === null) return;
    // style-check keep: read when the countdown starts, used when it stops.
    const startedAt = Date.now();
    // style-check keep: the timeout id is kept from the start to the cleanup that clears it.
    const timer = setTimeout(() => onExpire(id), remaining.current);
    return () => {
      clearTimeout(timer);
      if (remaining.current !== null) remaining.current -= Date.now() - startedAt;
    };
  }, [id, isPaused, onExpire]);
  return null;
}

/**
 * `show` and `dismiss` toasts from anywhere inside `ToastProvider`.
 * @public
 */
export function useToast(): ToastAPI {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast must be used within ToastProvider');
  return api;
}
