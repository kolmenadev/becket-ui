import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { drawer as drawerRecipe } from '@becket-ui/tokens/recipes';
import { Button } from './Button';
import { CloseIcon } from './Glyphs';
import { Text } from './Text';
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  type DrawerProps,
} from './Drawer';

const meta: Meta<typeof Drawer> = {
  title: 'Overlays/Drawer',
  component: Drawer,
  args: { placement: 'end' },
  argTypes: {
    placement: { control: { type: 'select' }, options: drawerRecipe.variantMap.placement },
  },
  parameters: {
    docs: {
      description: {
        component:
          'RTL: inside `dir="rtl"` `placement="start"` sits on the right edge and `"end"` on the left.',
      },
    },
    controls: { include: ['placement'] },
  },
};
export default meta;

type Story = StoryObj<DrawerProps>;

export const Default: Story = {
  render: function DrawerDemo(args: DrawerProps) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open drawer
        </Button>
        <Drawer
          {...args}
          open={open}
          onOpenChange={setOpen}
          title="Filters"
          footer={
            <Button variant="primary" onClick={() => setOpen(false)}>
              Done
            </Button>
          }
        >
          <Text>Same a11y as Dialog: Escape, backdrop, focus return. Placement is CSS.</Text>
        </Drawer>
      </>
    );
  },
};

export const ForcedColors: Story = {
  render: (args) => (
    <Drawer {...args} defaultOpen title="Filters">
      <Text>Close keeps a visible focus outline in a contrast theme.</Text>
    </Drawer>
  ),
  parameters: { forcedColors: true },
};

export const Start: Story = {
  ...Default,
  args: { placement: 'start' },
};

// Starts open so catalogs and design tools show the panel, not only the trigger.
export const Open: Story = {
  render: function OpenDrawerDemo(args: DrawerProps) {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open drawer
        </Button>
        <Drawer
          {...args}
          open={open}
          onOpenChange={setOpen}
          title="Filters"
          footer={
            <Button variant="primary" onClick={() => setOpen(false)}>
              Done
            </Button>
          }
        >
          <Text>Same a11y as Dialog: Escape, backdrop, focus return. Placement is CSS.</Text>
        </Drawer>
      </>
    );
  },
};

export const CloseNaming: Story = {
  render: () => (
    <Drawer defaultOpen>
      <DrawerHeader>
        <DrawerTitle>Discard draft?</DrawerTitle>
        <DrawerClose aria-label="Close">
          <CloseIcon />
        </DrawerClose>
      </DrawerHeader>
      <DrawerBody>
        <Text>Visible text names the button. An icon needs an aria-label.</Text>
      </DrawerBody>
      <DrawerFooter>
        <DrawerClose>Cancel</DrawerClose>
      </DrawerFooter>
    </Drawer>
  ),
};

// style-check keep: MAV-218 names this story RTL, an initialism like the others in the catalog.
export const RTL: Story = {
  ...Open,
  args: { placement: 'start' },
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
};
