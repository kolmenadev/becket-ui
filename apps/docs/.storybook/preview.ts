import type { Preview } from '@storybook/react';
import { createElement } from 'react';

import '../../../packages/tokens/index.css';
import { ComponentDocsPage } from './ComponentDocsPage';

export default {
  tags: ['autodocs'],
  decorators: [
    (Story, context) => {
      // Only follow an explicit background pick. With none selected, :root
      // already renders dark, and hosts that reuse these decorators (the
      // Claude Design sync) keep control of data-theme.
      if (context.globals.backgrounds?.value) {
        document.documentElement.setAttribute(
          'data-theme',
          context.globals.backgrounds?.value === 'light' ? 'light' : 'dark',
        );
      }
      // Paint stories on Becket's own surface so hosts with their own page
      // chrome (Claude Design preview cards) don't put light text on white.
      return createElement(
        'div',
        {
          style: {
            background: 'var(--beckui--colors-background)',
            color: 'var(--beckui--colors-text)',
            padding: '0.75rem',
          },
        },
        Story(),
      );
    },
  ],
  parameters: {
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#171923' },
        { name: 'light', value: '#ffffff' },
      ],
    },
    docs: { page: ComponentDocsPage },
    controls: {
      exclude:
        /^(on[A-Z].*|dangerouslySetInnerHTML|suppressContentEditableWarning|suppressHydrationWarning)$/,
    },
    options: {
      storySort: {
        order: [
          'Introduction',
          'Foundations',
          'Layout',
          'Typography',
          'Buttons',
          'Forms',
          'Overlays',
          'Disclosure',
          'Feedback',
          'Data Display',
          'Navigation',
          'Accessibility',
        ],
      },
    },
  },
} satisfies Preview;
