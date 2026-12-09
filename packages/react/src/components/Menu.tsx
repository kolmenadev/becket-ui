'use client';

import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type DetailsHTMLAttributes,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type ToggleEvent,
} from 'react';
import { menu as menuRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

const MenuContext = createContext<{ closeAndRestoreFocus: () => void } | null>(null);

function menuItems(root: HTMLDetailsElement | null) {
  return [...(root?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];
}

/** @public */
export type MenuProps = Omit<DetailsHTMLAttributes<HTMLDetailsElement>, 'onToggle'> & {
  label: ReactNode;
};

/**
 * A list of actions behind a button (Menu + MenuItem); to pick a value, use Select.
 * Focus returns to the trigger on activation and on Escape.
 * @public
 */
export const Menu = forwardRef<HTMLDetailsElement, MenuProps>(
  ({ label, className, children, onKeyDown, onBlur, onPointerDownCapture, ...props }, ref) => {
    const detailsRef = useRef<HTMLDetailsElement>(null);
    const [expanded, setExpanded] = useState(false);
    // Which item gets focus once the menu has opened: ArrowUp asks for the last, anything else the first.
    const triggerID = useId();
    const openFocusIndexRef = useRef(0);
    // style-check keep: set by the menu's capture handler and read by the document listener in the same event; state would render in between.
    const pressInsideRef = useRef(false);
    const styles = menuRecipe();

    const close = () => {
      if (detailsRef.current) detailsRef.current.open = false;
    };

    // Syncs with the document: a press outside the menu closes it, so a second menu opening closes the first.
    // style-check keep: subscribes to document pointerdown, which is outside React.
    useEffect(() => {
      if (!expanded) return;
      // style-check keep: removeEventListener needs the same function reference that addEventListener got.
      const closeOnOutsidePress = () => {
        // The menu marks its own presses (onPointerDownCapture below): from document, the target is retargeted to the
        // host inside a shadow root, and composedPath leaves out a closed one, so neither can tell inside from outside.
        if (pressInsideRef.current) pressInsideRef.current = false;
        else close();
      };
      document.addEventListener('pointerdown', closeOnOutsidePress);
      return () => document.removeEventListener('pointerdown', closeOnOutsidePress);
    }, [expanded]);

    const focusItem = (index: number) => {
      const items = menuItems(detailsRef.current);
      if (items.length === 0) return;
      items[(index + items.length) % items.length]?.focus();
    };

    return (
      <MenuContext.Provider
        value={{
          closeAndRestoreFocus: () => {
            const details = detailsRef.current;
            if (!details) return;
            // Same two lines as Escape: a helper used only twice stays inline.
            close();
            // Focus on <body> means nobody placed it: Safari doesn't focus a clicked button, and an
            // item can blur itself. The trigger still gets it back.
            if (
              !(document.activeElement instanceof Node) ||
              document.activeElement === document.body ||
              details.contains(document.activeElement)
            )
              details.querySelector('summary')?.focus();
          },
        }}
      >
        <details
          ref={(node) => {
            detailsRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          className={mergeClassName(styles.root, className)}
          {...props}
          onToggle={(event: ToggleEvent<HTMLDetailsElement>) => {
            setExpanded(event.currentTarget.open);
            if (event.currentTarget.open) {
              // One focus decision per open: the keydown above only records its choice, because a
              // second frame scheduled here would run later and move focus back to the first item.
              requestAnimationFrame(() => {
                // Still open: a menu closed by an outside press before this frame must not pull focus back from where it went.
                if (detailsRef.current?.open) focusItem(openFocusIndexRef.current);
                openFocusIndexRef.current = 0;
              });
            }
          }}
          onKeyDown={(event: KeyboardEvent<HTMLDetailsElement>) => {
            onKeyDown?.(event);
            if (event.defaultPrevented) return;
            const details = detailsRef.current;
            if (!details) return;

            if (event.key === 'Escape') {
              // Same two lines as closeAndRestoreFocus: a helper used only twice stays inline.
              close();
              details.querySelector('summary')?.focus();
              return;
            }

            if (event.key === 'Tab' && details.open) {
              close();
              return;
            }

            if (event.key === 'Home' && details.open) {
              event.preventDefault();
              focusItem(0);
              return;
            }

            if (event.key === 'End' && details.open) {
              event.preventDefault();
              focusItem(menuItems(details).length - 1);
              return;
            }

            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            const items = menuItems(details);
            if (items.length === 0) return;
            if (!details.open) {
              openFocusIndexRef.current = event.key === 'ArrowUp' ? -1 : 0;
              details.open = true;
              return;
            }
            const index = items.findIndex((item) => item === document.activeElement);
            focusItem(index < 0 ? 0 : index + (event.key === 'ArrowDown' ? 1 : -1));
          }}
          onPointerDownCapture={(event: ReactPointerEvent<HTMLDetailsElement>) => {
            onPointerDownCapture?.(event);
            pressInsideRef.current = true;
            // The press reaches document synchronously; clearing after it keeps a press on a closed menu's trigger from muting the next outside press.
            setTimeout(() => {
              pressInsideRef.current = false;
            });
          }}
          onBlur={(event: FocusEvent<HTMLDetailsElement>) => {
            onBlur?.(event);
            // A null relatedTarget (window blur, a click on nothing focusable) keeps it open; focus is already elsewhere, so it isn't moved.
            if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) close();
          }}
        >
          <summary
            id={triggerID}
            className={styles.trigger}
            aria-haspopup="menu"
            aria-expanded={expanded}
          >
            {label}
          </summary>
          <div className={styles.content} role="menu" aria-labelledby={triggerID}>
            {children}
          </div>
        </details>
      </MenuContext.Provider>
    );
  },
);

Menu.displayName = 'Menu';

/** @public */
export const MenuItem = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className, onClick, type = 'button', tabIndex = -1, ...props }, ref) => {
    // style-check keep: a hook can't run inside the click handler, so the context is read here.
    const menu = useContext(MenuContext);
    return (
      <button
        ref={ref}
        type={type}
        role="menuitem"
        {...props}
        tabIndex={tabIndex}
        className={mergeClassName(menuRecipe().item, className)}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) menu?.closeAndRestoreFocus();
        }}
      />
    );
  },
);

MenuItem.displayName = 'MenuItem';
