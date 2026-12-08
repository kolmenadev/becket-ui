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
  tags: ['status:beta', 'runtime:required'],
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
// The parent decides when it closes: Escape and Cancel ask, and only "Discard" or the primary action closes. The footer keeps its buttons so focus stays put.
export const Controlled: Story = {
  render: function ControlledDrawerDemo(args: DrawerProps) {
    const [open, setOpen] = useState(true);
    const [isConfirming, setIsConfirming] = useState(false);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open drawer
        </Button>
        <Drawer
          {...args}
          open={open}
          onOpenChange={(next) => (next ? setOpen(true) : setIsConfirming(true))}
          title="Edit filters"
          footer={
            <>
              <Button variant="outline" onClick={() => setIsConfirming(!isConfirming)}>
                {isConfirming ? 'Keep editing' : 'Cancel'}
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setIsConfirming(false);
                  setOpen(false);
                }}
              >
                {isConfirming ? 'Discard' : 'Apply'}
              </Button>
            </>
          }
        >
          <Text>{isConfirming ? 'Discard changes?' : 'Press Escape: the drawer asks before it closes.'}</Text>
        </Drawer>
      </>
    );
  },
};

// style-check keep: RTL is an initialism and keeps one case; the story id and name stay "RTL".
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
