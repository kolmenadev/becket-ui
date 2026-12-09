import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { list as listRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type ListProps = ComponentPropsWithoutRef<'ul'> & {
  /** `ol` for ordered steps; defaults the marker to decimal. */
  as?: 'ul' | 'ol';
  spacing?: 'xs' | 'sm' | 'md';
  marker?: 'disc' | 'decimal' | 'none';
};

/**
 * A bulleted, numbered or unmarked list (List + ListItem); for rows and columns, use Table.
 * @public
 */
export const List = forwardRef<HTMLUListElement & HTMLOListElement, ListProps>(
  ({ as: Component = 'ul', spacing = 'sm', marker, className, ...props }, ref) => (
    <Component
      ref={ref}
      // list-style: none makes WebKit drop the list semantics, so the role puts them back.
      role={marker === 'none' ? 'list' : undefined}
      {...props}
      className={mergeClassName(
        listRecipe({ spacing, marker: marker ?? (Component === 'ol' ? 'decimal' : 'disc') }),
        className,
      )}
    />
  ),
);

List.displayName = 'List';

/** @public */
export type ListItemProps = ComponentPropsWithoutRef<'li'>;

/** @public */
export const ListItem = forwardRef<HTMLLIElement, ListItemProps>((props, ref) => <li ref={ref} {...props} />);

ListItem.displayName = 'ListItem';
