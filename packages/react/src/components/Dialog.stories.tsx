import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Button } from './Button';
import { CloseIcon } from './Glyphs';
import { Text } from './Text';
import { TextField } from './TextField';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  type DialogProps,
} from './Dialog';

const meta: Meta<typeof Dialog> = {
  tags: ['status:beta', 'runtime:required'],
  title: 'Overlays/Dialog',
  component: Dialog,
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          "Description: put a short `DialogDescription` first when the dialog needs one. Without one, the dialog has no description: the body never describes it (MAV-355).\n\nFocus: Tab past the last control, or Shift+Tab past the first, either moves to the browser's own interface, with the next Tab back in the dialog, or wraps inside the dialog; the browser decides. That is what native `showModal()` does: the page behind stays inert, so focus never reaches it and there is no trap, and Becket doesn't wrap focus in JS the way the APG modal pattern does (MAV-269).",
      },
    },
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
            Native dialog. Escape and backdrop click close it. Focus starts on the dialog itself,
            because it holds no field outside the footer.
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

// The description part keeps a form body from being read aloud as the description on open (MAV-223).
export const WithDescription: Story = {
  render: function DescribedDialogDemo() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open dialog
        </Button>
        <Dialog
          open={open}
          onOpenChange={setOpen}
          title="Rename project"
          footer={
            <>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setOpen(false)}>
                Rename
              </Button>
            </>
          }
        >
          <DialogDescription>Links to the old name keep working.</DialogDescription>
          <TextField label="Project name" defaultValue="Becket" />
        </Dialog>
      </>
    );
  },
};

// The parent decides when it closes: Escape and Cancel ask, and only "Discard" or the primary action closes. The footer keeps its buttons so focus stays put.
export const Controlled: Story = {
  render: function ControlledDialogDemo() {
    const [open, setOpen] = useState(true);
    const [isConfirming, setIsConfirming] = useState(false);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open dialog
        </Button>
        <Dialog
          open={open}
          onOpenChange={(next) => (next ? setOpen(true) : setIsConfirming(true))}
          title="Edit profile"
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
                {isConfirming ? 'Discard' : 'Save'}
              </Button>
            </>
          }
        >
          <Text>
            {isConfirming ? 'Discard changes?' : 'Press Escape: the dialog asks before it closes.'}
          </Text>
        </Dialog>
      </>
    );
  },
};

export const CloseNaming: Story = {
  render: () => (
    <Dialog titleFromChild defaultOpen>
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
