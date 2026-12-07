import type { Meta, StoryObj } from '@storybook/react';
import { SkipLink, type SkipLinkProps } from './SkipLink';
import { Text } from './Text';

// style-check keep: Storybook's default export convention, as in every stories file.
const meta: Meta<typeof SkipLink> = {
  tags: ['status:beta', 'runtime:optional'],
  // style-check keep: the title keeps the story IDs and visual references stable; MAV-218 doesn't move it.
  title: 'Accessibility/SkipLink',
  component: SkipLink,
  parameters: {
    docs: {
      description: {
        component:
          'RTL: inside `dir="rtl"` the focused link appears at the top right, the start edge.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<SkipLinkProps>;

export const Default: Story = {
  render: () => (
    <>
      <SkipLink href="#story-main" />
      <main id="story-main">
        <Text color="muted">Press Tab: the skip link appears at the top, on the start edge.</Text>
      </main>
    </>
  ),
};

export const ForcedColors: Story = { ...Default, parameters: { forcedColors: true } };

// style-check keep: MAV-218 names this story RTL, an initialism like the others in the catalog.
// style-check keep: RTL is an initialism and keeps one case; the story id and name stay "RTL".
export const RTL: Story = {
  ...Default,
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
};
