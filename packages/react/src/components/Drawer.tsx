'use client';

import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type DialogHTMLAttributes,
  type ElementType,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { drawer as drawerRecipe } from '@becket-ui/tokens/recipes';
import { mergeIDs } from '../helpers/mergeIDs';
import { assignRef, useNativeDialog } from '../helpers/nativeDialog';
import { CloseIcon } from './Glyphs';
import { mergeClassName } from '../helpers/mergeClassName';

const DrawerContext = createContext<{
  setOpen: (open: boolean) => void;
  label: string | undefined;
  labelledBy: string | undefined;
  titleID: string;
  descriptionPartID: string;
  registerTitle: (id: string | undefined) => void;
  registerDescriptionPart: (id: string | undefined) => void;
} | null>(null);

function useDrawer() {
  const ctx = useContext(DrawerContext);
  if (!ctx) {
    throw new Error('Drawer parts must be used within Drawer');
  }
  return ctx;
}

/** @public */
export type DrawerProps = Omit<DialogHTMLAttributes<HTMLDialogElement>, 'open' | 'title'> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: 'start' | 'end';
  /** Composed heading. When set, Drawer renders header + close. */
  title?: ReactNode;
  /** Composed actions (pass `Button` nodes). When set, Drawer renders the footer. */
  footer?: ReactNode;
  /** Same as Dialog: `alertdialog` disables backdrop dismiss. */
  role?: 'dialog' | 'alertdialog';
  /** Accessible name of the composed close button. Defaults are English. */
  closeLabel?: string;
  /** Set when a `DrawerTitle` child names the drawer, so the type knows it has a name. */
  titleFromChild?: true;
  children?: ReactNode;
} &
  // A drawer needs a name (WCAG 4.1.2), and only these props tell the type it has one.
  (
    | { title: Exclude<ReactNode, boolean | null | undefined> }
    | { 'aria-label': string }
    | { 'aria-labelledby': string }
    | { titleFromChild: true }
  );

/**
 * A modal panel from the start or end edge for longer content, such as filters or details; for a short question, use Dialog.
 * @public
 */
export const Drawer = forwardRef<HTMLDialogElement, DrawerProps>(
  (
    {
      open,
      defaultOpen = false,
      onOpenChange,
      placement = 'end',
      title,
      footer,
      role = 'dialog',
      closeLabel = 'Close',
      className,
      children,
      onClick,
      onClose,
      onCancel,
      // Only the type reads it: the title part names the drawer at runtime.
      titleFromChild: _titleFromChild,
      ...props
    },
    ref,
  ) => {
    const innerRef = useRef<HTMLDialogElement>(null);
    // `false` or `true` from untyped code renders no text, so it is no title and the name warning still fires.
    const hasTitle = title != null && typeof title !== 'boolean';
    const {
      setOpen,
      handleNativeClose,
      handleCancel,
      titleID,
      labelledBy,
      describedBy,
      registerTitle,
      descriptionPartID,
      registerDescriptionPart,
    } = useNativeDialog(innerRef, {
      open,
      defaultOpen,
      onOpenChange,
      titlePresent: hasTitle,
      isNamedByProps: Boolean(props['aria-label']?.trim() || props['aria-labelledby']?.trim()),
    });

    return (
      <DrawerContext.Provider
        value={{
          setOpen,
          label: props['aria-label'],
          labelledBy: mergeIDs(props['aria-labelledby'], labelledBy),
          titleID,
          descriptionPartID,
          registerTitle,
          registerDescriptionPart,
        }}
      >
        <dialog
          ref={(node) => {
            innerRef.current = node;
            assignRef(ref, node);
          }}
          role={role}
          tabIndex={-1}
          className={mergeClassName(drawerRecipe({ placement }).root, className)}
          {...props}
          aria-labelledby={mergeIDs(props['aria-labelledby'], labelledBy)}
          aria-describedby={mergeIDs(props['aria-describedby'], describedBy)}
          onClick={(event: MouseEvent<HTMLDialogElement>) => {
            onClick?.(event);
            if (event.defaultPrevented || role === 'alertdialog') return;
            // A click on ::backdrop is dispatched to the dialog with coordinates outside its box; a
            // click in the dialog's own padding lands inside it. Keyboard clicks report detail 0.
            if (event.target !== event.currentTarget || event.detail === 0) return;
            const box = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < box.left ||
              event.clientX > box.right ||
              event.clientY < box.top ||
              event.clientY > box.bottom
            )
              setOpen(false);
          }}
          onClose={(event) => {
            onClose?.(event);
            handleNativeClose();
          }}
          onCancel={(event) => {
            onCancel?.(event);
            handleCancel(event);
          }}
        >
          {/* `title != null`, not hasTitle: `title={cond && 'x'}` keeps the body wrapper, so its inputs don't remount. */}
          {title != null || footer != null ? (
            <>
              {hasTitle && (
                <DrawerHeader>
                  <DrawerTitle>{title}</DrawerTitle>
                  <DrawerClose aria-label={closeLabel} />
                </DrawerHeader>
              )}
              <DrawerBody>{children}</DrawerBody>
              {footer != null && <DrawerFooter>{footer}</DrawerFooter>}
            </>
          ) : (
            children
          )}
        </dialog>
      </DrawerContext.Provider>
    );
  },
);

Drawer.displayName = 'Drawer';

/** @public */
export const DrawerHeader = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<'div'>>(
  ({ className, ...props }, ref) => {
    return <div ref={ref} {...props} className={mergeClassName(drawerRecipe().header, className)} />;
  },
);
DrawerHeader.displayName = 'DrawerHeader';

/** @public */
export type DrawerTitleProps = ComponentPropsWithoutRef<'h2'> & { as?: ElementType };

/** @public */
export const DrawerTitle = forwardRef<HTMLHeadingElement, DrawerTitleProps>(
  ({ className, as: Comp = 'h2', id, ...props }, ref) => {
    const { titleID, registerTitle } = useDrawer();
    // A consumer id is kept, and the dialog's aria-labelledby follows it (MAV-356).
    useLayoutEffect(() => {
      registerTitle(id ?? titleID);
      return () => registerTitle(undefined);
    }, [id, titleID, registerTitle]);
    return (
      <Comp
        ref={ref}
        id={id ?? titleID}
        {...props}
        className={mergeClassName(drawerRecipe().title, className)}
      />
    );
  },
);
DrawerTitle.displayName = 'DrawerTitle';

/** @public */
export const DrawerBody = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<'div'>>(
  ({ className, ...props }, ref) => {
    const { label, labelledBy } = useDrawer();
    const innerRef = useRef<HTMLDivElement>(null);
    // Not assignRef in an inline callback: that would call a consumer's callback ref on every render and drop the
    // cleanup it returns. as: the div is mounted whenever React sets the handle.
    useImperativeHandle(ref, () => innerRef.current as HTMLDivElement, []);
    const [isTabStop, setIsTabStop] = useState(false);
    // The body scrolls, so a keyboard user needs a tab stop in it (WCAG 2.1.1). A field or link inside is one; only
    // long plain text needs the body itself to be one. Overflow is layout, so it's measured, not derived.
    // style-check keep: syncs with the browser's layout and DOM through observers.
    useEffect(() => {
      const body = innerRef.current;
      // jsdom has no ResizeObserver, and no layout to measure.
      if (!body || typeof ResizeObserver === 'undefined') return;
      const resizes = new ResizeObserver(() =>
        setIsTabStop(
          body.scrollHeight > body.clientHeight &&
            ![
              ...body.querySelectorAll(
                'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), summary, [contenteditable]:not([contenteditable="false"]), [tabindex]:not(:disabled)',
              ),
            ].some(
              // The same test useNativeDialog uses to pick the first focus: a control nobody can reach is no tab stop.
              // jsdom has no checkVisibility, and test setups often add a ResizeObserver to it.
              (control) =>
                !control.matches('[tabindex^="-"]') &&
                !control.closest('[hidden], [inert]') &&
                control.checkVisibility?.({ visibilityProperty: true }) !== false,
            ),
        ),
      );
      // The body keeps its height while its content grows, so the content is observed too. A child can add or hide
      // content without this component rendering; starting over observes the new elements and always reports once.
      // style-check keep: used three times, and removeEventListener needs the same function that was added.
      const remeasure = () => {
        resizes.disconnect();
        for (const element of [body, ...body.children]) resizes.observe(element);
      };
      const mutations = new MutationObserver((records) => {
        // A controlled input rewrites value on every key, and a combobox moves aria-activedescendant on every arrow.
        // Any other attribute can hide a control through the consumer's CSS ([data-hidden] { visibility: hidden }),
        // which keeps its size, so no resize reports it.
        if (records.every((record) => ['value', 'aria-activedescendant'].includes(record.attributeName ?? ''))) return;
        remeasure();
      });
      // The attribute that hides a control can sit on the dialog around the body too. Ancestors outside the dialog
      // stay unobserved: watching the whole page would measure again on every change anywhere in the app.
      mutations.observe(body.closest('dialog') ?? body, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true,
      });
      // An image that loads inside a child of fixed height overflows it with nothing observed changing size, under
      // the overlay scrollbars of macOS and phones. load doesn't bubble, so it's caught on the way down.
      body.addEventListener('load', remeasure, true);
      remeasure();
      return () => {
        mutations.disconnect();
        resizes.disconnect();
        body.removeEventListener('load', remeasure, true);
      };
    }, []);
    return (
      <div
        ref={innerRef}
        {...(isTabStop && {
          role: 'region',
          tabIndex: 0,
          'aria-label': label,
          'aria-labelledby': labelledBy,
        })}
        {...props}
        className={mergeClassName(drawerRecipe().body, className)}
      />
    );
  },
);
DrawerBody.displayName = 'DrawerBody';

/**
 * Short text that describes the drawer; without one, the drawer has no description.
 * @public
 */
export const DrawerDescription = forwardRef<HTMLParagraphElement, ComponentPropsWithoutRef<'p'>>(
  ({ className, id, ...props }, ref) => {
    const { descriptionPartID, registerDescriptionPart } = useDrawer();
    // style-check keep: tells the root, which renders before its parts, that a description part is mounted (as the title does); a layout effect, so the first painted frame already points at it.
    useLayoutEffect(() => {
      registerDescriptionPart(id ?? descriptionPartID);
      return () => registerDescriptionPart(undefined);
    }, [id, descriptionPartID, registerDescriptionPart]);
    return (
      <p
        ref={ref}
        id={id ?? descriptionPartID}
        {...props}
        className={mergeClassName(drawerRecipe().body, className)}
      />
    );
  },
);
DrawerDescription.displayName = 'DrawerDescription';

/** @public */
export const DrawerFooter = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<'div'>>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        data-becket-dialog-footer=""
        {...props}
        className={mergeClassName(drawerRecipe().footer, className)}
      />
    );
  },
);
DrawerFooter.displayName = 'DrawerFooter';

/** @public */
export const DrawerClose = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<'button'>>(
  ({ className, children, type = 'button', onClick, ...props }, ref) => {
    const { setOpen } = useDrawer();
    return (
      <button
        ref={ref}
        type={type}
        data-becket-dialog-close=""
        {...props}
        // Visible children name the button (WCAG 2.5.3 Label in Name); only the default glyph
        // needs "Close".
        aria-label={props['aria-label'] ?? (children == null ? 'Close' : undefined)}
        className={mergeClassName(drawerRecipe().close, className)}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(false);
        }}
      >
        {children ?? <CloseIcon aria-hidden />}
      </button>
    );
  },
);
DrawerClose.displayName = 'DrawerClose';
