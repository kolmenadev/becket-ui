import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';

import { Button } from './Button';
import { Dialog } from './Dialog';
import { Flex } from './Flex';
import { ToastProvider, useToast, type ToastProviderProps } from './Toast';

// style-check keep: useToast needs the provider above it, so it runs in a child component.
function ToastButtons() {
  const toast = useToast();
  return (
    <Flex gap="sm" wrap="wrap">
      <Button
        size="sm"
        onClick={() =>
          toast.show({ status: 'success', title: 'Saved', description: 'Your changes are live.' })
        }
      >
        Success
      </Button>
      <Button
        size="sm"
        onClick={() =>
          toast.show({
            status: 'info',
            title: 'Export started',
            description: 'We will email you the file.',
          })
        }
      >
        Info
      </Button>
      <Button
        size="sm"
        onClick={() =>
          toast.show({
            status: 'success',
            title: 'Item archived',
            action: (
              <Button size="sm" variant="neutral">
                Undo
              </Button>
            ),
          })
        }
      >
        Success with action
      </Button>
      <Button
        size="sm"
        onClick={() =>
          toast.show({
            status: 'danger',
            title: 'Upload failed',
            description: 'The connection dropped before the file finished.',
            action: (
              <Button size="sm" variant="neutral">
                Retry
              </Button>
            ),
          })
        }
      >
        Danger (stays)
      </Button>
    </Flex>
  );
}

export default {
  tags: ['status:beta', 'runtime:required'],
  title: 'Feedback/Toast',
  component: ToastProvider,
  args: { duration: 5000, labels: { region: 'Notifications', dismiss: 'Dismiss' } },
  argTypes: {
    duration: { control: { type: 'number' } },
    labels: { control: { type: 'object' } },
  },
  parameters: { controls: { include: ['duration', 'labels'] } },
} satisfies Meta<typeof ToastProvider>;

// Toasts pause while the pointer or focus is on them; `danger` ones and ones with an action stay until dismissed.
export const Default: StoryObj<ToastProviderProps> = {
  render: (args) => (
    <ToastProvider {...args}>
      <ToastButtons />
    </ToastProvider>
  ),
};

// style-check keep: useToast needs the provider above it, so it runs in a child component.
function ShowOnMount() {
  const toast = useToast();
  // style-check keep: shows the toasts once after mount, as if they had just arrived.
  useEffect(() => {
    toast.show({ id: 'saved', status: 'success', title: 'Saved', duration: null });
    toast.show({
      id: 'sync',
      status: 'info',
      title: 'Sync paused',
      description: 'You are offline. Changes sync when you reconnect.',
      duration: null,
    });
    toast.show({
      id: 'failed',
      status: 'danger',
      title: 'Upload failed',
      description: 'The connection dropped before the file finished.',
      action: (
        <Button size="sm" variant="neutral">
          Retry
        </Button>
      ),
    });
  }, [toast]);
  return null;
}

export const Stacked: StoryObj<ToastProviderProps> = {
  render: (args) => (
    <ToastProvider {...args}>
      <ShowOnMount />
    </ToastProvider>
  ),
};

// style-check keep: useToast needs the provider above it, so it runs in a child component.
function ArchiveDialog() {
  // style-check keep: a hook, so it can't be called inside the click handler.
  const toast = useToast();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Archive project">
        <Button
          size="sm"
          onClick={() =>
            toast.show({
              status: 'warning',
              title: 'Project archived',
              action: (
                <Button size="sm" variant="neutral">
                  Undo
                </Button>
              ),
            })
          }
        >
          Archive
        </Button>
      </Dialog>
    </>
  );
}

// While a Dialog or Drawer is open, toasts render inside it: the page behind a modal is inert.
export const FromDialog: StoryObj<ToastProviderProps> = {
  render: (args) => (
    <ToastProvider {...args}>
      <ArchiveDialog />
    </ToastProvider>
  ),
};
