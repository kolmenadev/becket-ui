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
import { tooltip as tooltipRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';
import { mergeIDs } from '../helpers/mergeIDs';
import { assignRef } from '../helpers/nativeDialog';

/** @public */
export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

/** @public */
export type TooltipProps = {
  /** Short hint text, or inline elements only: the tip is a span, so a `div` in it breaks inside a `<p>`. */
  content: ReactNode;
  children: ReactNode;
  placement?: TooltipPlacement;
  /** Delay before open on hover/focus (ms). */
  delayMs?: number;
  disabled?: boolean;
  /** Whether the tip is open; pair it with `onOpenChange`. */
  open?: boolean;
  /** Whether the tip starts open, when `open` isn't set. */
  defaultOpen?: boolean;
  /** Called when hover, focus, blur, Escape or a scroll opens or closes the tip. */
  onOpenChange?: (open: boolean) => void;
  /** Class names for the tip. */
  className?: string;
  /** The tip's id, which the trigger's `aria-describedby` names; a generated one when unset. */
  id?: string;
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
  (
    {
      content,
      children,
      placement = 'top',
      delayMs = 200,
      disabled = false,
      open,
      defaultOpen = false,
      onOpenChange,
      className,
      id,
    },
    ref,
  ) => {
    // style-check keep: a hook can't run conditionally, so the generated id is made on every render and id wins after.
    const generatedID = useId();
    const tipID = id ?? generatedID;
    const triggerRef = useRef<HTMLElement | null>(null);
    const tipRef = useRef<HTMLSpanElement | null>(null);
    const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isHovered = useRef(false);
    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
    const [shouldAddTabStop, setShouldAddTabStop] = useState(false);
    const [isWrapped, setIsWrapped] = useState(false);
    const canOpen = !disabled && content != null && content !== '';
    const isOpen = canOpen && (open ?? uncontrolledOpen);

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

    // State as well as the ref, so the tip is placed again when the trigger node appears or
    // changes: a child that drops its ref is wrapped a render later, after an open tip was skipped.
    const [trigger, setTrigger] = useState<HTMLElement | null>(null);

    const setTriggerRef = useCallback(
      (node: HTMLElement | null) => {
        // A class component hands the ref its instance, which has no DOM methods; null wraps it.
        triggerRef.current = node?.nodeType === Node.ELEMENT_NODE ? node : null;
        // A null is skipped: a cloned trigger gets a new ref function each render, so React detaches
        // and reattaches it on every commit, and setting null in between would render twice each time.
        if (triggerRef.current) setTrigger(triggerRef.current);
        assignRef(ref, node);
      },
      [ref],
    );

    const changeOpen = useCallback(
      (next: boolean) => {
        // The stored state, not isOpen: a tip closed only by `disabled` is still open underneath,
        // and would show again when re-enabled unless a close clears it.
        if (next === (open ?? uncontrolledOpen)) return;
        if (open === undefined) setUncontrolledOpen(next);
        onOpenChange?.(next);
      },
      [onOpenChange, open, uncontrolledOpen],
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
      showTimer.current = setTimeout(() => changeOpen(true), delayMs);
    }, [canOpen, changeOpen, clearShowTimer, delayMs]);

    const clearHideTimer = useCallback(() => {
      if (hideTimer.current != null) {
        clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
    }, []);

    const close = useCallback(() => {
      clearShowTimer();
      clearHideTimer();
      changeOpen(false);
    }, [changeOpen, clearHideTimer, clearShowTimer]);

    useEffect(
      () => () => {
        clearShowTimer();
        clearHideTimer();
      },
      [clearHideTimer, clearShowTimer],
    );

    useEffect(() => {
      if (!isOpen) return;
      // Capture phase: a Dialog or Drawer around the trigger must not see this Escape. A manual
      // popover has no Escape of its own.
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
      // WCAG 1.4.13 persistent: the tip stays while the trigger is hovered or focused, and its
      // placement follows the trigger; otherwise a scroll or resize closes it.
      // style-check keep: removing a listener takes the same function reference that was added.
      const handleScroll = () => {
        if (!isHovered.current && !triggerRef.current?.contains(document.activeElement)) close();
      };
      window.addEventListener('keydown', handleKey, true);
      window.addEventListener('scroll', handleScroll, true);
      window.addEventListener('resize', handleScroll);
      return () => {
        window.removeEventListener('keydown', handleKey, true);
        window.removeEventListener('scroll', handleScroll, true);
        window.removeEventListener('resize', handleScroll);
      };
    }, [close, isOpen]);

    // Layout effect: the tip is shown and placed before the browser paints, so it never flashes at
    // the popover's default spot, the center of the viewport.
    useLayoutEffect(() => {
      const tip = tipRef.current;
      if (!isOpen || !tip || !trigger) return;
      // Firefox 160 places an anchored element as if no ancestor of its anchor were transformed, so a
      // trigger inside a transformed element (a Dialog a consumer animates) gets the JS placement.
      // style-check keep: the loop walks it up to the first transformed ancestor, or to null.
      let transformed = trigger.parentElement;
      while (transformed) {
        // style-check keep: one computed style, read for each of the four transform properties.
        const style = getComputedStyle(transformed);
        if (
          style.transform !== 'none' ||
          style.translate !== 'none' ||
          style.scale !== 'none' ||
          style.rotate !== 'none'
        ) {
          break;
        }
        transformed = transformed.parentElement;
      }
      // Anchor positioning keeps the tip beside its trigger in CSS, through scroll and resize. It's
      // feature-detected; an engine without it gets the placement in JS below.
      if (!transformed && globalThis.CSS?.supports('anchor-name: --a')) {
        // style-check keep: read before the tip's name is added, so the cleanup can put it back.
        const inlineAnchorName = trigger.style.getPropertyValue('anchor-name');
        // anchor-name takes a list: a name the trigger already has (Menu anchors its popup to its
        // button) stays beside the tip's.
        trigger.style.setProperty(
          'anchor-name',
          [
            getComputedStyle(trigger).getPropertyValue('anchor-name'),
            `--beckui-tooltip-${CSS.escape(tip.id)}`,
          ]
            .filter((name) => name !== 'none' && name !== '')
            .join(', '),
        );
        tip.style.setProperty('position-anchor', `--beckui-tooltip-${CSS.escape(tip.id)}`);
        tip.setAttribute('data-anchored', '');
        tip.togglePopover(true);
        return () => {
          // A tip removed with this commit (disabled, no content, unmounted) is already gone from
          // the top layer, and togglePopover throws on a disconnected element.
          if (tip.isConnected) tip.togglePopover(false);
          // An empty value removes the property.
          trigger.style.setProperty('anchor-name', inlineAnchorName);
          // The next open may take the JS placement, which the anchored margin would offset.
          tip.style.removeProperty('position-anchor');
          tip.removeAttribute('data-anchored');
        };
      }
      // style-check keep: runs on open, and again as the scroll and resize listener, which is removed by reference.
      const place = () => {
        const triggerBox = trigger.getBoundingClientRect();
        const tipBox = tip.getBoundingClientRect();
        // 8px between the trigger and the tip; a tip that would leave the viewport is held 4px
        // inside it. In the top layer the tip is fixed to the viewport, even inside a Dialog a
        // consumer transforms, so these coordinates need no correction.
        tip.style.top = `${Math.min(
          Math.max(
            4,
            placement === 'bottom'
              ? triggerBox.bottom + 8
              : placement === 'left' || placement === 'right'
                ? triggerBox.top + triggerBox.height / 2 - tipBox.height / 2
                : triggerBox.top - tipBox.height - 8,
          ),
          Math.max(4, window.innerHeight - tipBox.height - 4),
        )}px`;
        tip.style.left = `${Math.min(
          Math.max(
            4,
            placement === 'left'
              ? triggerBox.left - tipBox.width - 8
              : placement === 'right'
                ? triggerBox.right + 8
                : triggerBox.left + triggerBox.width / 2 - tipBox.width / 2,
          ),
          Math.max(4, window.innerWidth - tipBox.width - 4),
        )}px`;
      };
      tip.togglePopover(true);
      place();
      window.addEventListener('scroll', place, true);
      window.addEventListener('resize', place);
      return () => {
        window.removeEventListener('scroll', place, true);
        window.removeEventListener('resize', place);
        // Same as above: a tip removed with this commit can't be toggled.
        if (tip.isConnected) tip.togglePopover(false);
        // The next open may be anchored, where a set top or left would offset the tip from its area.
        tip.style.removeProperty('top');
        tip.style.removeProperty('left');
      };
    }, [isOpen, placement, content, trigger]);

    // style-check keep: runs after every commit (no dependency list), since focus can move onto a
    // control inside the trigger, and a trigger component can drop the cloned aria-describedby.
    useLayoutEffect(() => {
      // A control inside the trigger is what assistive tech announces on focus, so it's described.
      const node = triggerRef.current?.contains(document.activeElement)
        ? document.activeElement
        : triggerRef.current;
      if (
        !canOpen ||
        !node ||
        (node.getAttribute('aria-describedby') ?? '').split(' ').includes(tipID)
      ) {
        return;
      }
      node.setAttribute(
        'aria-describedby',
        [node.getAttribute('aria-describedby'), tipID].filter(Boolean).join(' '),
      );
      return () => {
        node.setAttribute(
          'aria-describedby',
          (node.getAttribute('aria-describedby') ?? '')
            .split(' ')
            .filter((describedBy) => describedBy !== '' && describedBy !== tipID)
            .join(' '),
        );
        if (node.getAttribute('aria-describedby') === '') node.removeAttribute('aria-describedby');
      };
    });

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
        'aria-describedby'?: string;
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
            // A prop, not set in an effect, so the server HTML already names the tip. Only when
            // there is one: a cloned aria-describedby, even undefined, would replace the child's own.
            ...(canOpen
              ? { 'aria-describedby': mergeIDs(child.props['aria-describedby'], tipID) }
              : {}),
            // Only when added: a cloned tabIndex, even undefined, would replace the child's own.
            ...(child.props.tabIndex == null && shouldAddTabStop && canOpen ? { tabIndex: 0 } : {}),
          })
        ) : (
          <span
            ref={setTriggerRef}
            tabIndex={shouldAddTabStop && canOpen ? 0 : undefined}
            aria-describedby={canOpen ? tipID : undefined}
            onMouseEnter={hoverHandlers.onMouseEnter}
            onMouseLeave={hoverHandlers.onMouseLeave}
            onFocus={hoverHandlers.onFocus}
            onBlur={hoverHandlers.onBlur}
            style={{ display: 'inline-flex', maxWidth: '100%', verticalAlign: 'middle' }}
          >
            {children}
          </span>
        )}
        {/* A span, not a div: the tip sits beside its trigger, often inside a <p>, where a div is
            invalid HTML that the parser moves out and hydration then mismatches. It renders on the
            server too, closed, so the trigger's aria-describedby names it before any JS runs. */}
        {canOpen ? (
          <span
            ref={tipRef}
            id={tipID}
            role="tooltip"
            popover="manual"
            onMouseEnter={hoverHandlers.onMouseEnter}
            onMouseLeave={hoverHandlers.onMouseLeave}
            className={mergeClassName(tooltipRecipe({ placement }), className)}
          >
            {content}
          </span>
        ) : null}
      </>
    );
  },
);

Tooltip.displayName = 'Tooltip';
