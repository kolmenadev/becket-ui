'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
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
  /** Default auto-dismiss time in milliseconds. Default 5000. */
  duration?: number;
  /** The notifications region's name ("Notifications") and each toast's dismiss button name ("Dismiss"). Defaults are English. */
  labels?: { region?: string; dismiss?: string };
};

const ToastContext = createContext<ToastAPI | null>(null);

/**
 * Wrap the app once so `useToast().show()` can show brief messages that disappear; for a message that must stay, use Alert.
 * @public
 */
export function ToastProvider({ children, duration = 5000, labels }: ToastProviderProps) {
  const [toasts, setToasts] = useState<(ToastOptions & { id: string; version: number })[]>([]);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  // The region moves outside React, and a move can drop the focus inside it without a blur React
  // sees: a render runs the focus repair below.
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  const count = useRef(0);
  // Where focus was before it entered the region, so a dismissed toast can give it back.
  const returnFocus = useRef<HTMLElement | null>(null);
  const region = useRef<HTMLElement>(null);
  const home = useRef<HTMLDivElement>(null);
  // While a modal dialog is open, everything outside it is inert, the top layer included: a toast
  // there would be neither announced nor reachable. So the region renders into this node, which
  // moves between its home, where the provider is, and the topmost open modal. Moving one node keeps
  // React from remounting the live lists: a list mounted with its message doesn't announce it, and
  // its timers restart.
  // style-check keep: created once; inlined, every render would make a new node.
  const [node] = useState(() => {
    if (typeof document === 'undefined') return null;
    const element = document.createElement('div');
    // No box, so the region, which is fixed, is all a flex or grid parent sees: no extra gap.
    element.style.display = 'contents';
    return element;
  });
  // A portal can't hydrate, so the server and the hydrating render put the region in place, and
  // the render after hydration moves it into the node. A client-only render uses the node at once.
  const container = useSyncExternalStore(
    () => () => {},
    () => node,
    () => null,
  );
  // style-check keep: dialogs open, close and leave the DOM outside React.
  useLayoutEffect(() => {
    // style-check keep: narrows the ref for the observer's callback.
    const resting = home.current;
    if (!container || !resting) return;
    // style-check keep: the open modals, the last opened on top, kept between the observer's calls.
    // The browser stacks them in that order, not in the document's, and has no way to read it.
    let stack: Element[] = [];
    // style-check keep: passed to the observer, and run once now for a modal already open.
    const follow = (records: MutationRecord[] = []) => {
      // The node's own document, not the global: a test environment torn down before the
      // observer's last callback has no global document left.
      // style-check keep: one query, read for each modal below.
      const open = [...container.ownerDocument.querySelectorAll('dialog:modal')];
      // The open modals shown in this batch, in the order they were shown, so one closed and shown
      // again goes back on top. A modal open before the observer started has no record, and `open`
      // set again on an open modal has one with an old value: neither moves in the browser's order.
      // style-check keep: read twice to build the stack.
      const shown = records
        .map(
          (record) =>
            record.attributeName === 'open' &&
            record.oldValue === null &&
            open.find((each) => each === record.target),
        )
        .filter((each, index, all): each is Element => !!each && all.lastIndexOf(each) === index);
      stack = [
        ...stack.filter((each) => open.includes(each) && !shown.includes(each)),
        ...open.filter((each) => !stack.includes(each) && !shown.includes(each)),
        ...shown,
      ];
      // A modal opened from a toast is inside the region, which can't move into it. The other toasts
      // stay inert while it's open, as everything outside a modal does.
      const modal = stack.filter((each) => !container.contains(each)).at(-1);
      // At home the region has the theme around the provider. A provider inside the top modal is
      // already reachable there.
      const target = !modal || modal.contains(resting) ? resting : modal;
      // Appending a node where it already is would be a mutation too, and call this again. A modal
      // opened from a toast loses its modal state when the region moves, and stays open but
      // modeless: the region waits where it is until that modal closes.
      if (container.parentNode !== target && !container.querySelector('dialog:modal')) {
        target.append(container);
        rerender();
      }
      // At home the region has the theme around the provider; in a modal it keeps the provider's,
      // or the default dark when nothing around the provider sets one. Synced on every call, since
      // the theme around the provider can change while the region is away.
      // style-check keep: read once, to test and to set.
      const theme =
        container.parentNode === resting
          ? null
          : (resting.closest('[data-theme]')?.getAttribute('data-theme') ?? 'dark');
      // Setting the same value would be a mutation too, and call this again.
      if (container.getAttribute('data-theme') === theme) return;
      if (theme) container.setAttribute('data-theme', theme);
      else container.removeAttribute('data-theme');
    };
    follow();
    // `open` changes when a dialog opens or closes, and a removed dialog fires no event at all.
    // `data-theme` can change around the provider while the region is in a modal.
    // The callback runs before the task ends, so a dialog closed right after a toast shows (Save,
    // then close) hands the list back home in the same task. It only runs one query, so a
    // busy page pays one per batch of mutations.
    const observer = new MutationObserver(follow);
    observer.observe(container.ownerDocument.documentElement, {
      subtree: true,
      childList: true,
      attributeFilter: ['open', 'data-theme'],
      attributeOldValue: true,
    });
    return () => {
      observer.disconnect();
      container.remove();
    };
  }, [container]);
  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);
  const show = useCallback((toast: ToastOptions) => {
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
  }, []);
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
  // isn't announced. Assertive and polite can't share one list, because a live region's politeness
  // can't change per message.
  // style-check keep: the same region renders in place, or inside the moving node.
  const notifications = (
    <section
      ref={region}
      aria-label={labels?.region ?? 'Notifications'}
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
                  labels={{ dismiss: labels?.dismiss }}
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
      {/* Where the node rests. React owns this element and never moves it, so it can unmount while
      the node is in a modal. */}
      <div ref={home} style={{ display: 'contents' }}>
        {!container && notifications}
      </div>
      {container && createPortal(notifications, container)}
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
