import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Button } from './Button';
import { CloseIcon } from './Glyphs';
import { Text } from './Text';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  type DialogProps,
} from './Dialog';

const meta: Meta<typeof Dialog> = {
  title: 'Overlays/Dialog',
  component: Dialog,
  parameters: {
    controls: { disable: true },
  },
};
export default meta;

type Story = StoryObj<DialogProps>;

export const Default: Story = {
  render: function DialogDemo() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open dialog
        </Button>
        <Dialog
          open={open}
          onOpenChange={setOpen}
          title="Confirm"
          footer={
            <>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setOpen(false)}>
                Confirm
              </Button>
            </>
          }
        >
          <Text>
            Native dialog. Escape and backdrop click close it. Focus moves to Cancel, not Close.
          </Text>
        </Dialog>
      </>
    );
  },
};

export const ForcedColors: Story = {
  render: () => (
    <Dialog defaultOpen title="Confirm">
      <Text>Close keeps a visible focus outline in a contrast theme.</Text>
    </Dialog>
  ),
  parameters: { forcedColors: true },
};

export const Alert: Story = {
  render: function AlertDialogDemo() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Delete
        </Button>
        <Dialog
          role="alertdialog"
          open={open}
          onOpenChange={setOpen}
          title="Delete item?"
          footer={
            <>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setOpen(false)}>
                Delete
              </Button>
            </>
          }
        >
          <Text>This cannot be undone. Backdrop click does not dismiss an alertdialog.</Text>
        </Dialog>
      </>
    );
  },
};

// Starts open so catalogs and design tools show the panel, not only the trigger.
export const Open: Story = {
  render: function OpenDialogDemo() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open dialog
        </Button>
        <Dialog
          open={open}
          onOpenChange={setOpen}
          title="Invite teammate"
          footer={
            <>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setOpen(false)}>
                Send invite
              </Button>
            </>
          }
        >
          <Text>They get an email with a link to join this workspace.</Text>
        </Dialog>
      </>
    );
  },
};

export const CloseNaming: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogHeader>
        <DialogTitle>Discard draft?</DialogTitle>
        <DialogClose aria-label="Close">
          <CloseIcon />
        </DialogClose>
      </DialogHeader>
      <DialogBody>
        <Text>Visible text names the button. An icon needs an aria-label.</Text>
      </DialogBody>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
      </DialogFooter>
    </Dialog>
  ),
};
