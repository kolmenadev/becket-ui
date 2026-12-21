import { Button, Card, CardBody, Heading, Stack, TextField } from '@becket-ui/react';

export function InviteCard() {
  return (
    <Card fullWidth>
      <CardBody>
        <Stack as="form" gap="md">
          <Heading as="h2" size="md">
            Invite your team
          </Heading>
          <TextField label="Email" type="email" name="email" fullWidth />
          <Button type="submit" variant="primary">
            Send invite
          </Button>
        </Stack>
      </CardBody>
    </Card>
  );
}
