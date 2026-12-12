'use client';

import {
  createContext,
  forwardRef,
  useContext,
  useLayoutEffect,
  useRef,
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
  titleID: string;
  descriptionID: string;
  descriptionPartID: string;
  registerTitle: (id: string | undefined) => void;
  registerDescription: (id: string | undefined) => void;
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
      descriptionID,
      labelledBy,
      describedBy,
      registerTitle,
      registerDescription,
      descriptionPartID,
      registerDescriptionPart,
    } = useNativeDialog(innerRef, {
      open,
      defaultOpen,
      onOpenChange,
      titlePresent: hasTitle,
      descriptionPresent: children != null && children !== false,
      isNamedByProps: Boolean(props['aria-label']?.trim() || props['aria-labelledby']?.trim()),
    });

    return (
      <DrawerContext.Provider
        value={{
          setOpen,
          titleID,
          descriptionID,
          descriptionPartID,
          registerTitle,
          registerDescription,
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
          {hasTitle || footer != null ? (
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
  ({ className, children, id, ...props }, ref) => {
    const { descriptionID, registerDescription } = useDrawer();
    const hasContent = children != null && children !== false;
    useLayoutEffect(() => {
      registerDescription(hasContent ? (id ?? descriptionID) : undefined);
      return () => registerDescription(undefined);
    }, [hasContent, id, descriptionID, registerDescription]);
    return (
      <div
        ref={ref}
        id={id ?? descriptionID}
        {...props}
        className={mergeClassName(drawerRecipe().body, className)}
      >
        {children}
      </div>
    );
  },
);
DrawerBody.displayName = 'DrawerBody';

/**
 * Short text that describes the drawer; when rendered, it replaces the body as the description.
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
