import { Button, Card, CardBody, Heading, Stack, TextField } from '@becket-ui/react';

export function InviteCard() {
  return (
    <Card>
      <CardBody>
        <Stack as="form" gap="md">
          <Heading as="h2" size="md">
            Invite your team
          </Heading>
          <TextField label="Email" type="email" name="email" />
          <Button type="submit">Send invite</Button>
        </Stack>
      </CardBody>
    </Card>
  );
}
