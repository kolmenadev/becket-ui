import {
  Avatar,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Flex,
  Hide,
  SimpleGrid,
  Stack,
  Step,
  Steps,
  Switch,
  Tag,
  Text,
} from '@becket-ui/react';

// A picture of the library made with the library: nothing in it can be used or focused, and the names
// are made up.
export function Showcase() {
  return (
    <SimpleGrid columns={{ base: 1, md: 3 }} gap="lg" data-showcase="" aria-hidden inert lang="en">
      <Card size="lg" fullWidth variant="outline">
        <CardHeader>
          <CardTitle as="p">Your team</CardTitle>
        </CardHeader>
        <CardBody>
          <Stack gap="md">
            <Flex gap="md" align="center" justify="between">
              <Flex gap="md" align="center">
                <Avatar name="Ana Ríos" />
                <Text>Ana Ríos</Text>
              </Flex>
              <Tag variant="primary">Owner</Tag>
            </Flex>
            <Flex gap="md" align="center" justify="between">
              <Flex gap="md" align="center">
                <Avatar name="Leo Park" />
                <Text>Leo Park</Text>
              </Flex>
              <Tag>Editor</Tag>
            </Flex>
            <Flex gap="md" align="center" justify="between">
              <Flex gap="md" align="center">
                <Avatar name="Noor Haddad" />
                <Text>Noor Haddad</Text>
              </Flex>
              <Tag variant="outline">Invited</Tag>
            </Flex>
          </Stack>
        </CardBody>
      </Card>
      <Card size="lg" fullWidth variant="outline">
        <CardHeader>
          <CardTitle as="p">Notifications</CardTitle>
        </CardHeader>
        <CardBody>
          <Stack gap="md">
            <Switch label="New comments" defaultChecked />
            <Switch label="Weekly summary" defaultChecked />
            <Switch label="Product news" />
            <Flex gap="sm">
              <Button variant="primary" size="sm">
                Save
              </Button>
              <Button size="sm">Cancel</Button>
            </Flex>
          </Stack>
        </CardBody>
      </Card>
      <Hide below="md">
        <Card size="lg" fullWidth variant="outline">
          <CardHeader>
            <CardTitle as="p">Launch checklist</CardTitle>
          </CardHeader>
          <CardBody>
            <Steps orientation="vertical" size="sm">
              <Step status="complete" title="Pick your colors" />
              <Step status="complete" title="Invite your team" />
              <Step status="current" title="Review the first screen" />
              <Step status="upcoming" title="Publish" />
            </Steps>
          </CardBody>
        </Card>
      </Hide>
    </SimpleGrid>
  );
}
