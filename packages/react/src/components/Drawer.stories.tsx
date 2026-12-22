import type { Meta, StoryObj } from '@storybook/react';
import { useState, type ComponentType } from 'react';
import { drawer as drawerRecipe } from '@becket-ui/tokens/recipes';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { CloseIcon } from './Glyphs';
import { VStack } from './Stack';
import { Text } from './Text';
import { TextField } from './TextField';
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerDescription,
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
          'RTL: inside `dir="rtl"` `placement="start"` sits on the right edge and `"end"` on the left.\n\nDescription: put a short `DrawerDescription` first when the drawer needs one. Without one, the drawer has no description: the body never describes it (MAV-355).\n\nFocus: Tab past the last control, or Shift+Tab past the first, either moves to the browser\'s own interface, with the next Tab back in the drawer, or wraps inside the drawer; the browser decides. That is what native `showModal()` does: the page behind stays inert, so focus never reaches it and there is no trap, and Becket doesn\'t wrap focus in JS the way the APG modal pattern does (MAV-269).',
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
  render: (args: DrawerProps) => (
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

// The description part keeps a form body from being read aloud as the description on open (MAV-223).
export const WithDescription: Story = {
  render: function DescribedDrawerDemo(args: DrawerProps) {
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
          title="Edit profile"
          footer={
            <Button variant="primary" onClick={() => setOpen(false)}>
              Save
            </Button>
          }
        >
          <DrawerDescription>Your name shows on comments and invites.</DrawerDescription>
          <TextField label="Display name" defaultValue="Ada" />
        </Drawer>
      </>
    );
  },
};

export const LongContent: Story = {
  render: function LongDrawerDemo(args: DrawerProps) {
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
          title="Ships from"
          footer={
            <>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setOpen(false)}>
                Apply
              </Button>
            </>
          }
        >
          <VStack gap="sm">
            {[
              'Argentina',
              'Australia',
              'Austria',
              'Belgium',
              'Brazil',
              'Canada',
              'Chile',
              'Colombia',
              'Denmark',
              'Finland',
              'France',
              'Germany',
              'Greece',
              'Iceland',
              'India',
              'Ireland',
              'Italy',
              'Japan',
              'Kenya',
              'Mexico',
              'Netherlands',
              'New Zealand',
              'Norway',
              'Peru',
              'Poland',
              'Portugal',
              'South Korea',
              'Spain',
              'Sweden',
              'Uruguay',
            ].map((country) => (
              <Checkbox key={country} label={country} />
            ))}
          </VStack>
        </Drawer>
      </>
    );
  },
};

export const CloseNaming: Story = {
  render: () => (
    <Drawer titleFromChild defaultOpen>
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
          <Text>
            {isConfirming ? 'Discard changes?' : 'Press Escape: the drawer asks before it closes.'}
          </Text>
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
    // Typed by hand: DrawerProps is a union, so Story is too, and TypeScript can't infer the parameter.
    (Story: ComponentType) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
};
