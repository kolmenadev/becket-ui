'use client';

import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import { menu as menuRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

const MenuContext = createContext<{ closeAndRestoreFocus: () => void } | null>(null);

// Disabled items stay in the list: APG menus keep them focusable, so arrows land on them.
function menuItems(menu: HTMLElement | null) {
  return [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
}

// CSS anchor positioning places the menu where the engine has it. Elsewhere this does, from the
// trigger's box: under it and start-aligned, above it when it fits only there, and kept inside the
// viewport. Called before the popover shows, when it has no size yet, so the first frame is already
// under the trigger and lined up with its start edge, and again once it has one. Viewport
// coordinates are physical, so it sets top, and left or right: the start side, which needs no width.
function placeMenu(trigger: HTMLElement | null, menu: HTMLElement | null) {
  if (!trigger || !menu || CSS.supports('anchor-name: --a')) return;
  const anchor = trigger.getBoundingClientRect();
  const { width, height } = menu.getBoundingClientRect();
  // The recipe's start margin is the gap to the trigger, and it stays on top when the menu flips.
  const gap = parseFloat(getComputedStyle(menu).marginBlockStart) || 0;
  const viewportWidth = document.documentElement.clientWidth;
  // inset first: the popover's UA inset of 0 would otherwise hold the other sides.
  menu.style.inset = 'auto';
  menu.style.top = `${
    anchor.bottom + gap + height <= window.innerHeight || anchor.top - gap - height < 0
      ? anchor.bottom
      : anchor.top - height - 2 * gap
  }px`;
  if (getComputedStyle(trigger).direction === 'rtl')
    menu.style.right = `${Math.max(0, Math.min(viewportWidth - anchor.right, viewportWidth - width))}px`;
  else menu.style.left = `${Math.max(0, Math.min(anchor.left, viewportWidth - width))}px`;
}

/** @public */
export type MenuProps = Omit<ComponentPropsWithoutRef<'div'>, 'onToggle'> & {
  label: ReactNode;
  /** Props for the trigger button. The Menu's ref is the trigger, so these take none. */
  triggerProps?: ComponentPropsWithoutRef<'button'>;
  /** Controls the menu: it stays as `open` says, so pair it with `onOpenChange`. */
  open?: boolean;
  /** Opens the menu on mount, after hydration. */
  defaultOpen?: boolean;
  /** Called once per change, however the menu opened or closed. */
  onOpenChange?: (open: boolean) => void;
};

/**
 * A list of actions behind a button (Menu + MenuItem); to pick a value, use Select.
 * Focus returns to the trigger on activation and on Escape.
 * @public
 */
export const Menu = forwardRef<HTMLButtonElement, MenuProps>(
  (
    {
      label,
      triggerProps,
      open,
      defaultOpen = false,
      onOpenChange,
      className,
      children,
      onKeyDown,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const triggerRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const [isOpen, setOpen] = useState(false);
    // Only word characters and hyphens: the anchor name below is a CSS dashed ident built from it,
    // and React 19.0's ids (`:r0:`) or an identifierPrefix can hold characters an ident can't.
    const id = useId().replace(/[^\w-]/g, '');
    // Which item gets focus once the menu has opened: ArrowUp asks for the last, anything else the first.
    const openFocusIndexRef = useRef(0);
    // style-check keep: set by Escape's keydown and read by the toggle event that the close request fires later.
    const shouldFocusTriggerRef = useRef(false);
    const styles = menuRecipe();

    const focusItem = (index: number) => {
      const items = menuItems(menuRef.current);
      if (items.length === 0) return;
      items[(index + items.length) % items.length]?.focus();
    };

    // isOpen is a dependency so a change the parent didn't take is undone after the toggle event.
    // style-check keep: syncs the popover, which the browser opens and closes on its own, with a controlled `open`.
    useEffect(() => {
      if (open !== undefined && open !== isOpen) menuRef.current?.togglePopover(open);
    }, [open, isOpen]);

    // style-check keep: state keeps the first defaultOpen, like defaultValue on an input; a later value is ignored.
    const [isDefaultOpen] = useState(defaultOpen);
    // style-check keep: opens the popover, which only the DOM can do, once on mount.
    useEffect(() => {
      if (isDefaultOpen && open === undefined) menuRef.current?.togglePopover(true);
    }, [isDefaultOpen, open]);

    // placeMenu does nothing where anchor positioning follows the trigger.
    // style-check keep: subscribes to window scroll and resize, outside React, while the menu is open.
    useEffect(() => {
      if (!isOpen) return;
      // style-check keep: removeEventListener needs the same function reference that addEventListener got.
      const place = () => placeMenu(triggerRef.current, menuRef.current);
      window.addEventListener('scroll', place, true);
      window.addEventListener('resize', place);
      return () => {
        window.removeEventListener('scroll', place, true);
        window.removeEventListener('resize', place);
      };
    }, [isOpen]);

    return (
      <MenuContext.Provider
        value={{
          closeAndRestoreFocus: () => {
            menuRef.current?.togglePopover(false);
            // Focus on <body> means nobody placed it: Safari doesn't focus a clicked button, and an
            // item can blur itself. The trigger still gets it back.
            if (
              !(document.activeElement instanceof Node) ||
              document.activeElement === document.body ||
              menuRef.current?.contains(document.activeElement)
            )
              triggerRef.current?.focus();
          },
        }}
      >
        {/* The root only listens: key and focus events bubble to it from the trigger and the
            menu, both interactive, so one handler sees both. */}
        {/* eslint-disable-next-line jsx-a11y-x/no-static-element-interactions */}
        <div
          className={mergeClassName(styles.root, className)}
          {...props}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            const trigger = triggerRef.current;
            const menu = menuRef.current;
            if (event.defaultPrevented || !trigger || !menu || !(event.target instanceof Node))
              return;

            if (event.key === 'Escape') {
              // The close request after this keydown closes the popover, the innermost one first,
              // so an enclosing Dialog stays open. Closing it here would pass the request on to the
              // Dialog. The toggle event then moves focus to the trigger.
              shouldFocusTriggerRef.current = true;
              return;
            }

            if (event.target === trigger) {
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
              event.preventDefault();
              // Already open: no toggle event comes to move focus in.
              if (isOpen) {
                focusItem(event.key === 'ArrowUp' ? -1 : 0);
                return;
              }
              openFocusIndexRef.current = event.key === 'ArrowUp' ? -1 : 0;
              menu.togglePopover(true);
              return;
            }

            if (!menu.contains(event.target)) return;

            if (event.key === 'Tab') {
              // Focus moves from the trigger, so Tab lands on what follows the menu and Shift+Tab
              // stays on the trigger. Moved here rather than left to the popover's own focus return,
              // which not every engine does on hide.
              menu.togglePopover(false);
              trigger.focus();
              if (event.shiftKey) event.preventDefault();
              return;
            }

            if (event.key === 'Home' || event.key === 'End') {
              event.preventDefault();
              focusItem(event.key === 'Home' ? 0 : menuItems(menu).length - 1);
              return;
            }

            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            const index = menuItems(menu).findIndex((item) => item === document.activeElement);
            focusItem(index < 0 ? 0 : index + (event.key === 'ArrowDown' ? 1 : -1));
          }}
          onBlur={(event) => {
            onBlur?.(event);
            // A null relatedTarget (window blur, a press on nothing focusable) keeps it open; the
            // popover's light dismiss handles the press. Focus is already elsewhere, so it isn't moved.
            if (
              event.relatedTarget instanceof Node &&
              !event.currentTarget.contains(event.relatedTarget)
            )
              menuRef.current?.togglePopover(false);
          }}
        >
          <button
            {...triggerProps}
            ref={(node) => {
              triggerRef.current = node;
              if (typeof ref === 'function') ref(node);
              else if (ref) ref.current = node;
            }}
            type="button"
            id={`${id}-trigger`}
            className={mergeClassName(styles.trigger, triggerProps?.className)}
            // Inline, because the name has to be unique per menu; the recipe can't know it.
            style={{ ...triggerProps?.style, anchorName: `--${id}` }}
            aria-haspopup="menu"
            // TODO (MAV-433): drop aria-expanded once Safari is shown to expose the expanded state of a popovertarget invoker, as Chrome and Firefox do. The safari CI job can't show it: WebDriver reads no accessibility state.
            // Not in the server HTML, where "false" would be announced while a no-JS menu is open:
            // the store says false there and while hydrating, and true on every render after.
            aria-expanded={
              useSyncExternalStore(
                () => () => {},
                () => true,
                () => false,
              )
                ? isOpen
                : undefined
            }
            popoverTarget={`${id}-menu`}
          >
            {label}
          </button>
          <div
            ref={menuRef}
            id={`${id}-menu`}
            popover="auto"
            role="menu"
            aria-labelledby={`${id}-trigger`}
            className={styles.content}
            style={{ positionAnchor: `--${id}` }}
            onBeforeToggle={(event) => {
              // React bubbles toggle events from a popover nested inside this one.
              if (event.target !== event.currentTarget || event.newState !== 'open') return;
              placeMenu(triggerRef.current, menuRef.current);
              // Before the first paint of the open popover, now that it has a size.
              requestAnimationFrame(() => placeMenu(triggerRef.current, menuRef.current));
            }}
            onToggle={(event) => {
              // A queued toggle event coalesces an open and a close into one with equal states.
              if (event.target !== event.currentTarget || event.oldState === event.newState) return;
              setOpen(event.newState === 'open');
              onOpenChange?.(event.newState === 'open');
              if (event.newState === 'open') {
                shouldFocusTriggerRef.current = false;
                focusItem(openFocusIndexRef.current);
                openFocusIndexRef.current = 0;
                return;
              }
              if (!shouldFocusTriggerRef.current) return;
              shouldFocusTriggerRef.current = false;
              triggerRef.current?.focus();
            }}
          >
            {children}
          </div>
        </div>
      </MenuContext.Provider>
    );
  },
);

Menu.displayName = 'Menu';

/** @public */
export const MenuItem = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className, onClick, type = 'button', tabIndex, disabled, ...props }, ref) => {
    // style-check keep: a hook can't run inside the click handler, so the context is read here.
    const menu = useContext(MenuContext);
    return (
      <button
        ref={ref}
        type={type}
        role="menuitem"
        // Not `disabled`: APG keeps a disabled item focusable, so the arrows still reach it.
        aria-disabled={disabled || undefined}
        {...props}
        // Same store as Menu's: false in the server HTML, so a keyboard can Tab to the items of a
        // menu opened with no JS, and true once hydrated, where the arrows move focus.
        tabIndex={
          useSyncExternalStore(
            () => () => {},
            () => true,
            () => false,
          )
            ? (tabIndex ?? -1)
            : tabIndex
        }
        className={mergeClassName(menuRecipe().item, className)}
        onClick={(event) => {
          if (disabled) return;
          onClick?.(event);
          if (!event.defaultPrevented) menu?.closeAndRestoreFocus();
        }}
      />
    );
  },
);

MenuItem.displayName = 'MenuItem';
