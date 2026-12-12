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
import { dialog as dialogRecipe } from '@becket-ui/tokens/recipes';
import { mergeIDs } from '../helpers/mergeIDs';
import { assignRef, useNativeDialog } from '../helpers/nativeDialog';
import { CloseIcon } from './Glyphs';
import { mergeClassName } from '../helpers/mergeClassName';

const DialogContext = createContext<{
  setOpen: (open: boolean) => void;
  titleID: string;
  descriptionID: string;
  descriptionPartID: string;
  registerTitle: (id: string | undefined) => void;
  registerDescription: (id: string | undefined) => void;
  registerDescriptionPart: (id: string | undefined) => void;
} | null>(null);

function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('Dialog parts must be used within Dialog');
  }
  return ctx;
}

/** @public */
export type DialogProps = Omit<DialogHTMLAttributes<HTMLDialogElement>, 'open' | 'title'> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Composed heading. When set, Dialog renders header + close. */
  title?: ReactNode;
  /** Composed actions (pass `Button` nodes). When set, Dialog renders the footer. */
  footer?: ReactNode;
  /**
   * `alertdialog` is for confirms: no backdrop dismiss, Escape still closes,
   * initial focus is the first footer action (Cancel) when present.
   */
  role?: 'dialog' | 'alertdialog';
  /** Accessible name of the composed close button. Defaults are English. */
  closeLabel?: string;
  /** Set when a `DialogTitle` child names the dialog, so the type knows it has a name. */
  titleFromChild?: true;
  children?: ReactNode;
} &
  // A dialog needs a name (WCAG 4.1.2), and only these props tell the type it has one.
  (
    | { title: Exclude<ReactNode, boolean | null | undefined> }
    | { 'aria-label': string }
    | { 'aria-labelledby': string }
    | { titleFromChild: true }
  );

/**
 * A centered modal for a short question or task; for longer content from the edge of the screen, use Drawer.
 * @public
 */
export const Dialog = forwardRef<HTMLDialogElement, DialogProps>(
  (
    {
      open,
      defaultOpen = false,
      onOpenChange,
      title,
      footer,
      role = 'dialog',
      closeLabel = 'Close',
      className,
      children,
      onClick,
      onClose,
      onCancel,
      // Only the type reads it: the title part names the dialog at runtime.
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
      <DialogContext.Provider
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
          className={mergeClassName(dialogRecipe().root, className)}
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
                <DialogHeader>
                  <DialogTitle>{title}</DialogTitle>
                  <DialogClose aria-label={closeLabel} />
                </DialogHeader>
              )}
              <DialogBody>{children}</DialogBody>
              {footer != null && <DialogFooter>{footer}</DialogFooter>}
            </>
          ) : (
            children
          )}
        </dialog>
      </DialogContext.Provider>
    );
  },
);

Dialog.displayName = 'Dialog';

/** @public */
export const DialogHeader = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<'div'>>(
  ({ className, ...props }, ref) => {
    return <div ref={ref} {...props} className={mergeClassName(dialogRecipe().header, className)} />;
  },
);
DialogHeader.displayName = 'DialogHeader';

/** @public */
export type DialogTitleProps = ComponentPropsWithoutRef<'h2'> & { as?: ElementType };

/** @public */
export const DialogTitle = forwardRef<HTMLHeadingElement, DialogTitleProps>(
  ({ className, as: Comp = 'h2', id, ...props }, ref) => {
    const { titleID, registerTitle } = useDialog();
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
        className={mergeClassName(dialogRecipe().title, className)}
      />
    );
  },
);
DialogTitle.displayName = 'DialogTitle';

/** @public */
export const DialogBody = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<'div'>>(
  ({ className, children, id, ...props }, ref) => {
    const { descriptionID, registerDescription } = useDialog();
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
        className={mergeClassName(dialogRecipe().body, className)}
      >
        {children}
      </div>
    );
  },
);
DialogBody.displayName = 'DialogBody';

/**
 * Short text that describes the dialog; when rendered, it replaces the body as the description.
 * @public
 */
export const DialogDescription = forwardRef<HTMLParagraphElement, ComponentPropsWithoutRef<'p'>>(
  ({ className, id, ...props }, ref) => {
    const { descriptionPartID, registerDescriptionPart } = useDialog();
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
        className={mergeClassName(dialogRecipe().body, className)}
      />
    );
  },
);
DialogDescription.displayName = 'DialogDescription';

/** @public */
export const DialogFooter = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<'div'>>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        data-becket-dialog-footer=""
        {...props}
        className={mergeClassName(dialogRecipe().footer, className)}
      />
    );
  },
);
DialogFooter.displayName = 'DialogFooter';

/** @public */
export const DialogClose = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<'button'>>(
  ({ className, children, type = 'button', onClick, ...props }, ref) => {
    const { setOpen } = useDialog();
    return (
      <button
        ref={ref}
        type={type}
        data-becket-dialog-close=""
        {...props}
        // Visible children name the button (WCAG 2.5.3 Label in Name); only the default glyph
        // needs "Close".
        aria-label={props['aria-label'] ?? (children == null ? 'Close' : undefined)}
        className={mergeClassName(dialogRecipe().close, className)}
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
DialogClose.displayName = 'DialogClose';
