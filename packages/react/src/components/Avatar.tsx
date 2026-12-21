'use client';

import { forwardRef, useState, type ComponentPropsWithoutRef } from 'react';
import { avatar as avatarRecipe } from '@becket-ui/tokens/recipes';

import { mergeClassName } from '../helpers/mergeClassName';

/** @public */
export type AvatarProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  /** The person's name: the accessible name and the source of the initials. */
  name: string;
  /** Photo URL. Without it, or if it fails to load, the initials show (a person glyph at `sm`). */
  src?: string;
  /** Fibonacci steps: 20, 32, 52 or 84px. Default `md`. `sm` shows a person glyph instead of initials; use `md` or larger where identity matters. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
};

/**
 * Photo or initials in a circle.
 * Renders without JS; client JS only swaps to the initials when the photo fails to load.
 * @public
 */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(
  ({ name, src, size = 'md', className, ...props }, ref) => {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const styles = avatarRecipe({ size });
    return (
      <span ref={ref} role="img" aria-label={name} {...props} className={mergeClassName(styles.root, className)}>
        {src && failedSrc !== src ? (
          // The wrapper carries the name; the image itself is decorative.
          <img src={src} alt="" className={styles.image} onError={() => setFailedSrc(src ?? null)} />
        ) : (
          <>
            {/* The recipe shows the glyph at sm only, where it stands in for the initials. */}
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              focusable="false"
              className={styles.glyph}
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21a8 8 0 0 1 16 0z" />
            </svg>
            <span aria-hidden="true" className={styles.initials}>
              {/* The first and last word's first letters; a single word gives one. */}
              {name
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .filter((_, index, words) => index === 0 || index === words.length - 1)
                .map((word) => word[0])
                .join('')
                .toUpperCase()}
            </span>
          </>
        )}
      </span>
    );
  },
);

Avatar.displayName = 'Avatar';
