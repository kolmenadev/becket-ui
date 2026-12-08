import type { Meta, StoryObj } from '@storybook/react-vite';

import { breakpointOptions, knobs } from '../helpers/storybookControls';
import { Hide, type HideProps } from './Hide';
import { SimpleGrid } from './SimpleGrid';
import { Text } from './Text';

const meta: Meta<typeof Hide> = {
  tags: ['status:beta', 'runtime:none'],
  title: 'Layout/Hide',
  component: Hide,
  argTypes: {
    below: { control: { type: 'select' }, options: [...breakpointOptions] },
    from: { control: { type: 'select' }, options: [...breakpointOptions] },
    contents: { control: { type: 'boolean' } },
  },
  args: { contents: true },
  parameters: {
    ...knobs(['below', 'from', 'contents']),
    docs: {
      description: {
        component:
          "### Accessibility\n\n`display: contents` can drop the semantics of a landmark or list in some browsers. Do not use `as` with `nav`, `ul`, `ol` or `main`; set `contents={false}` if you need the element's own box and semantics.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<HideProps>;

export const Default: Story = {
  args: { below: 'lg' },
  render: (args: HideProps) => (
    <Hide {...args}>
      <Text>Hidden below the selected breakpoint.</Text>
    </Hide>
  ),
};

export const HideBelowDesktop: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Use the viewport toolbar. Below `lg` only the narrow-only line should show; from `lg` up only the first line should show.',
      },
    },
    controls: { disable: true },
  },
  render: () => (
    <SimpleGrid columns={{ base: 1, lg: 2 }} gap="md">
      <Hide below="lg">
        <Text>Visible from lg up (hidden below lg)</Text>
      </Hide>
      <Hide from="lg">
        <Text>Narrow-only (hidden from lg up)</Text>
      </Hide>
    </SimpleGrid>
  ),
};
