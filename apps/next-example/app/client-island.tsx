'use client';

import { useState } from 'react';
import { Button, Dialog, Stack, Switch, Text } from '@becket-ui/react';
import type { ButtonProps, DialogProps } from '@becket-ui/react';

// style-check keep: a consumer's typed wrapper, so this build fails if the packed types stop exporting ButtonProps or DialogProps (MAV-206).
function ConfirmDialog({ onConfirm, ...props }: DialogProps & { onConfirm: ButtonProps['onClick'] }) {
  return (
    <Dialog
      {...props}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => props.onOpenChange?.(false)}>
            Cancel
          </Button>
          <Button type="button" variant="primary" onClick={onConfirm}>
            Confirm
          </Button>
        </>
      }
    />
  );
}

export function ClientIsland() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [open, setOpen] = useState(false);

  return (
    <Stack gap="md" align="start">
      <Text>Client island (Switch + Dialog)</Text>
      <Switch
        checked={isEnabled}
        onCheckedChange={setIsEnabled}
        aria-label="Demo switch"
      />
      <Button type="button" variant="primary" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Confirm"
        onConfirm={() => setOpen(false)}
      >
        <Text>Native dialog. Escape and backdrop click close it.</Text>
      </ConfirmDialog>
    </Stack>
  );
}
