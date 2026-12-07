import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';
import { CloseIcon } from './Glyphs';
import { VisuallyHidden, type VisuallyHiddenProps } from './VisuallyHidden';

// style-check keep: the title keeps the story IDs and visual references stable; MAV-218 doesn't move it.
const meta: Meta<typeof VisuallyHidden> = { title: 'Accessibility/VisuallyHidden', component: VisuallyHidden, tags: ['status:beta', 'runtime:none'] };
export default meta;

type Story = StoryObj<VisuallyHiddenProps>;

export const Default: Story = {
  render: () => (
    <Button variant="neutral">
      <CloseIcon />
      <VisuallyHidden>Close dialog</VisuallyHidden>
    </Button>
  ),
};
