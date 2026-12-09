'use client';

import {
  Children,
  cloneElement,
  forwardRef,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEventHandler,
  type MouseEventHandler,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import { tooltip as tooltipRecipe } from '@becket-ui/tokens/recipes';

import { assignRef } from '../helpers/nativeDialog';

/** @public */
export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

/** @public */
export type TooltipProps = {
  /** Short glossary / hint text (or node). */
  content: ReactNode;
  children: ReactNode;
  placement?: TooltipPlacement;
  /** Delay before open on hover/focus (ms). */
  delayMs?: number;
  disabled?: boolean;
};

function chain<E>(their?: (event: E) => void, ours?: (event: E) => void) {
  return (event: E) => {
    their?.(event);
    ours?.(event);
  };
}

// Strict mode runs effects twice; a module flag keeps the warning to one call per session.
let hasWarnedHiddenTrigger = false;

// style-check keep: types the process global, since the component tsconfig does not load @types/node.
declare const process: { env: { NODE_ENV?: string } };

/**
 * A short text label for a control, shown on hover and focus; never put links or buttons in it.
 * Makes a trigger that isn't a tab stop into one; wrap a disabled button yourself.
 * @public
 */
export const Tooltip = forwardRef<HTMLElement, TooltipProps>(
  ({ content, children, placement = 'top', delayMs = 200, disabled = false }, ref) => {
    const tipID = useId();
    const triggerRef = useRef<HTMLElement | null>(null);
    const tipRef = useRef<HTMLDivElement | null>(null);
    const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isHovered = useRef(false);
    const [open, setOpen] = useState(false);
    const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
    const [isMounted, setIsMounted] = useState(false);
    const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
    const [shouldAddTabStop, setShouldAddTabStop] = useState(false);
    const [isWrapped, setIsWrapped] = useState(false);
    const canOpen = !disabled && content != null && content !== '';

    const childArray = Children.toArray(children);
    // style-check keep: read three times below to reset the classification when the trigger changes.
    const childType =
      childArray.length === 1 && isValidElement(childArray[0]) ? childArray[0].type : undefined;
    // Boxed: useState would call a component type as an initializer or an updater.
    const [classified, setClassified] = useState({ type: childType });
    // A new trigger may take the cloned props where the old one didn't, so it's classified again.
    if (childType !== classified.type) {
      setClassified({ type: childType });
      setIsWrapped(false);
      setShouldAddTabStop(false);
    }

    const setTriggerRef = useCallback(
      (node: HTMLElement | null) => {
        // A class component hands the ref its instance, which has no DOM methods; null wraps it.
        triggerRef.current = node?.nodeType === Node.ELEMENT_NODE ? node : null;
        assignRef(ref, node);
      },
      [ref],
    );

    const clearShowTimer = useCallback(() => {
      if (showTimer.current != null) {
        clearTimeout(showTimer.current);
        showTimer.current = null;
      }
    }, []);

    const scheduleOpen = useCallback(() => {
      if (!canOpen) return;
      clearShowTimer();
      showTimer.current = setTimeout(() => setOpen(true), delayMs);
    }, [canOpen, clearShowTimer, delayMs]);

    const clearHideTimer = useCallback(() => {
      if (hideTimer.current != null) {
        clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
    }, []);

    const close = useCallback(() => {
      clearShowTimer();
      clearHideTimer();
      setOpen(false);
      setCoords(null);
    }, [clearHideTimer, clearShowTimer]);

    useEffect(
      () => () => {
        clearShowTimer();
        clearHideTimer();
      },
      [clearHideTimer, clearShowTimer],
    );

    useEffect(() => {
      if (!open) return;
      // Capture phase: a Dialog or Drawer around the trigger must not see this Escape.
      // style-check keep: removing a listener takes the same function reference that was added.
      const handleKey = (event: KeyboardEvent) => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        event.preventDefault();
        // Chrome and Firefox still fire `cancel` on a modal dialog after a prevented Escape, so
        // the dialog would close with the tip. The listener leaves again once that event has fired.
        // style-check keep: removing a listener takes the same function reference that was added.
        const keepDialog = (cancel: Event) => cancel.preventDefault();
        window.addEventListener('cancel', keepDialog, true);
        setTimeout(() => window.removeEventListener('cancel', keepDialog, true));
        close();
      };
      const handleScroll = () => {
        // WCAG 1.4.13 persistent: the tip stays while the trigger is hovered or focused.
        if (!triggerRef.current || !tipRef.current) return;
        if (!isHovered.current && !triggerRef.current.contains(document.activeElement)) {
          close();
          return;
        }
        const trigger = triggerRef.current.getBoundingClientRect();
        const tip = tipRef.current.getBoundingClientRect();
        // 8px between the trigger and the tip; a tip that would leave the viewport is held 4px inside it.
        // The tip's rendered offset from its own top and left is where its containing block starts:
        // zero in the viewport, not zero inside a dialog a consumer transforms or animates.
        setCoords({
          top:
            Math.min(
              Math.max(
                4,
                placement === 'bottom' ? trigger.bottom + 8 : placement === 'left' || placement === 'right' ? trigger.top + trigger.height / 2 - tip.height / 2 : trigger.top - tip.height - 8,
              ),
              Math.max(4, window.innerHeight - tip.height - 4),
            ) -
            (tip.top - parseFloat(tipRef.current.style.top)),
          left:
            Math.min(
              Math.max(
                4,
                placement === 'left' ? trigger.left - tip.width - 8 : placement === 'right' ? trigger.right + 8 : trigger.left + trigger.width / 2 - tip.width / 2,
              ),
              Math.max(4, window.innerWidth - tip.width - 4),
            ) -
            (tip.left - parseFloat(tipRef.current.style.left)),
        });
      };
      window.addEventListener('keydown', handleKey, true);
      window.addEventListener('scroll', handleScroll, true);
      window.addEventListener('resize', handleScroll);
      return () => {
        window.removeEventListener('keydown', handleKey, true);
        window.removeEventListener('scroll', handleScroll, true);
        window.removeEventListener('resize', handleScroll);
      };
    }, [close, open, placement]);

    useLayoutEffect(() => {
      if (!open || !triggerRef.current || !tipRef.current) return;
      // The same placement as the scroll handler above, written out at both uses.
      const trigger = triggerRef.current.getBoundingClientRect();
      const tip = tipRef.current.getBoundingClientRect();
      // 8px between the trigger and the tip; a tip that would leave the viewport is held 4px inside it.
      // The tip's rendered offset from its own top and left is where its containing block starts:
      // zero in the viewport, not zero inside a dialog a consumer transforms or animates.
      setCoords({
        top:
          Math.min(
            Math.max(
              4,
              placement === 'bottom' ? trigger.bottom + 8 : placement === 'left' || placement === 'right' ? trigger.top + trigger.height / 2 - tip.height / 2 : trigger.top - tip.height - 8,
            ),
            Math.max(4, window.innerHeight - tip.height - 4),
          ) -
          (tip.top - parseFloat(tipRef.current.style.top)),
        left:
          Math.min(
            Math.max(
              4,
              placement === 'left' ? trigger.left - tip.width - 8 : placement === 'right' ? trigger.right + 8 : trigger.left + trigger.width / 2 - tip.width / 2,
            ),
            Math.max(4, window.innerWidth - tip.width - 4),
          ) -
          (tip.left - parseFloat(tipRef.current.style.left)),
      });
    }, [open, placement, content]);

    // style-check keep: syncs the trigger's DOM aria-describedby with the tooltip after every
    // commit (no dependency list), since a rerender can rewrite the caller's own description.
    useLayoutEffect(() => {
      // A control inside the trigger is what assistive tech announces on focus, so it's described.
      const node = triggerRef.current?.contains(document.activeElement)
        ? document.activeElement
        : triggerRef.current;
      if (!canOpen || !node) return;
      // Set on the node rather than cloned as a prop: Checkbox, Radio and the Field controls set
      // their own aria-describedby before spreading props, and a cloned one would replace it.
      node.setAttribute(
        'aria-describedby',
        [node.getAttribute('aria-describedby'), tipID].filter(Boolean).join(' '),
      );
      return () => {
        node.setAttribute(
          'aria-describedby',
          (node.getAttribute('aria-describedby') ?? '')
            .split(' ')
            .filter((id) => id !== '' && id !== tipID)
            .join(' '),
        );
        if (node.getAttribute('aria-describedby') === '') node.removeAttribute('aria-describedby');
      };
    });

    // style-check keep: reads the rendered DOM after every commit (no dependency list), since the
    // trigger can move into or out of a dialog. A modal dialog sits in the top layer, so a tip
    // portaled to the body would render behind it.
    useLayoutEffect(() => {
      setDialog(triggerRef.current?.closest('dialog') ?? null);
    });

    // The portal needs document, which the server lacks, so the first client render has to match the
    // server's and the tip mounts after hydration.
    useEffect(() => setIsMounted(true), []);

    const hoverHandlers = {
      onMouseEnter: () => {
        clearHideTimer();
        isHovered.current = true;
        scheduleOpen();
      },
      onMouseLeave: () => {
        isHovered.current = false;
        clearShowTimer();
        clearHideTimer();
        // WCAG 1.4.13 hoverable: 100ms is long enough to cross the gap from trigger to tip.
        // WCAG 1.4.13 persistent: a trigger that keeps keyboard focus keeps its tip; blur closes it.
        hideTimer.current = setTimeout(() => {
          if (!triggerRef.current?.contains(document.activeElement)) close();
        }, 100);
      },
      onFocus: scheduleOpen,
      onBlur: close,
    };

    // Cloning keeps the child's own element, layout, ref and tab stop. A Fragment takes no ref or
    // handlers, so it's wrapped like text.
    const child =
      !isWrapped &&
      childArray.length === 1 &&
      isValidElement<{
        ref?: Ref<HTMLElement>;
        tabIndex?: number;
        onMouseEnter?: MouseEventHandler<HTMLElement>;
        onMouseLeave?: MouseEventHandler<HTMLElement>;
        onFocus?: FocusEventHandler<HTMLElement>;
        onBlur?: FocusEventHandler<HTMLElement>;
      }>(childArray[0]) &&
      childArray[0].type !== Fragment
        ? childArray[0]
        : undefined;

    // style-check keep: reads the rendered DOM after every commit (no dependency list) to tell whether the trigger is a tab stop.
    useLayoutEffect(() => {
      const node = triggerRef.current;
      // A child that never attaches the ref doesn't forward cloned props, so it's wrapped instead.
      if (!node) {
        setIsWrapped(true);
        return;
      }
      if (shouldAddTabStop) {
        // The tab stop went out on the last render. A child that dropped it dropped the handlers too.
        if (child && canOpen && !node.hasAttribute('tabindex')) setIsWrapped(true);
        return;
      }
      if (
        child?.props.tabIndex != null ||
        [node, ...node.querySelectorAll('*')].some(
          (element) =>
            element.matches(
              'a[href], area[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]',
            ) &&
            // A negative tabindex, a hidden control or an inert one takes no Tab, so it doesn't count.
            !element.matches('[tabindex^="-"]') &&
            !element.closest('[hidden], [inert]') &&
            (element.checkVisibility?.({ visibilityProperty: true }) ??
              // jsdom has no checkVisibility; computed style still covers the element's own display.
              (getComputedStyle(element).display !== 'none' &&
                getComputedStyle(element).visibility !== 'hidden')),
        )
      ) {
        return;
      }
      setShouldAddTabStop(true);
      if (hasWarnedHiddenTrigger || node.getAttribute('aria-hidden') !== 'true') return;
      // Read inside try rather than behind typeof process: bundlers replace process.env.NODE_ENV
      // but don't define process, and unbundled ESM in a browser has no process at all.
      try {
        if (process.env.NODE_ENV === 'production') return;
      } catch {
        return;
      }
      hasWarnedHiddenTrigger = true;
      console.warn(
        '[Becket UI] Tooltip: the trigger is aria-hidden, so its tab stop has no accessible name. Give an Icon trigger an aria-label.',
      );
    });

    return (
      <>
        {child ? (
          cloneElement(child, {
            ref: (node: HTMLElement | null) => {
              assignRef(child.props.ref, node);
              setTriggerRef(node);
            },
            onMouseEnter: chain(child.props.onMouseEnter, hoverHandlers.onMouseEnter),
            onMouseLeave: chain(child.props.onMouseLeave, hoverHandlers.onMouseLeave),
            onFocus: chain(child.props.onFocus, hoverHandlers.onFocus),
            onBlur: chain(child.props.onBlur, hoverHandlers.onBlur),
            // Only when added: a cloned tabIndex, even undefined, would replace the child's own.
            ...(child.props.tabIndex == null && shouldAddTabStop && canOpen ? { tabIndex: 0 } : {}),
          })
        ) : (
          <span
            ref={setTriggerRef}
            tabIndex={shouldAddTabStop && canOpen ? 0 : undefined}
            onMouseEnter={hoverHandlers.onMouseEnter}
            onMouseLeave={hoverHandlers.onMouseLeave}
            onFocus={hoverHandlers.onFocus}
            onBlur={hoverHandlers.onBlur}
            style={{ display: 'inline-flex', maxWidth: '100%', verticalAlign: 'middle' }}
          >
            {children}
          </span>
        )}
        {canOpen && isMounted
          ? createPortal(
              <div
                ref={tipRef}
                id={tipID}
                role="tooltip"
                hidden={!open}
                onMouseEnter={hoverHandlers.onMouseEnter}
                onMouseLeave={hoverHandlers.onMouseLeave}
                className={tooltipRecipe({ placement })}
                style={{
                  top: coords?.top ?? -9999,
                  left: coords?.left ?? -9999,
                  visibility: coords ? 'visible' : 'hidden',
                }}
              >
                {content}
              </div>,
              dialog ?? document.body,
            )
          : null}
      </>
    );
  },
);

Tooltip.displayName = 'Tooltip';
