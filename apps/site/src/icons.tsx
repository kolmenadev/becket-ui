import type { ComponentProps, ReactNode } from 'react';
import { Icon } from '@becket-ui/react';

// On the grid and stroke of Becket's own glyphs, so both sets sit together. GitHub's mark is the one
// GitHub publishes, unchanged.
const shapes = {
  blocks: <path d="M8 3h8v8H8zM3 13h8v8H3zM13 13h8v8h-8z" />,
  book: <path d="M5 19V5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1 0-4h12" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  code: <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />,
  document: <path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7" />,
  dot: <circle cx="12" cy="12" r="9" fill="currentColor" />,
  drop: <path d="M12 3c4 4.5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6.5 6-11z" />,
  package: (
    <path d="M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5zM3.5 7.25L12 12l8.5-4.75M12 12v9.5" />
  ),
  scale: <path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z" />,
  terminal: <path d="M4 6l6 6-6 6M12 18h8" />,
  github: (
    <path
      fill="currentColor"
      stroke="none"
      transform="scale(1.5)"
      d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
    />
  ),
} satisfies Record<string, ReactNode>;

export function SiteIcon({
  name,
  color,
  ...props
}: Omit<ComponentProps<typeof Icon>, 'children'> & { name: keyof typeof shapes }) {
  return (
    <Icon {...props}>
      {
        // style-check keep: this is the SVG that Icon takes.
        <svg
          color={color}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          {shapes[name]}
        </svg>
      }
    </Icon>
  );
}
