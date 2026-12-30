import type { Meta, StoryObj } from '@storybook/react';
import { type ComponentType, useState } from 'react';
import { Box } from './Box';
import { Heading } from './Heading';
import { Link } from './Link';
import { List, ListItem } from './List';
import { Stack } from './Stack';
import { Text } from './Text';
import { Tab, TabList, TabPanel, Tabs, type TabsProps } from './Tabs';

const meta: Meta<typeof Tabs> = {
  tags: ['status:beta', 'runtime:required'],
  title: 'Disclosure/Tabs',
  component: Tabs,
  parameters: {
    docs: {
      description: {
        component:
          'Accessibility: WCAG 2.5.8 target size. Each tab is at least 24px high; a tab measures 39px in Chrome and Firefox. RTL: inside `dir="rtl"` the tabs run right to left and ArrowLeft moves to the next tab.',
      },
      withoutJS:
        "Without JS, the server HTML holds only the selected panel and the tabs don't switch, so the other panels can't be reached. When every section has to be reachable before JS loads, use one of the two stories below instead. Without JS Links shows every section and links to each from a list at the top. Without JS Details puts each section in a `<details>` with the same `name`, so opening one closes the others; a browser without `name` support opens each on its own, and every section is still reachable.",
    },
    controls: { disable: true },
  },
};
export default meta;

type Story = StoryObj<TabsProps>;

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="one">
      <TabList>
        <Tab value="one">Overview</Tab>
        <Tab value="two">Activity</Tab>
        <Tab value="three" disabled>
          Disabled
        </Tab>
      </TabList>
      <TabPanel value="one">
        <Text>First panel. Arrow keys move between tabs.</Text>
      </TabPanel>
      <TabPanel value="two">
        <Text>Second panel.</Text>
      </TabPanel>
      <TabPanel value="three">
        <Text>Hidden while disabled tab is unused.</Text>
      </TabPanel>
    </Tabs>
  ),
};

export const Controlled: Story = {
  render: function ControlledTabs() {
    const [value, setValue] = useState('overview');
    return (
      <Stack gap="md">
        <Tabs value={value} onValueChange={setValue}>
          <TabList>
            <Tab value="overview">Overview</Tab>
            <Tab value="activity">Activity</Tab>
            <Tab value="settings">Settings</Tab>
          </TabList>
          <TabPanel value="overview">
            <Text>Overview panel.</Text>
          </TabPanel>
          <TabPanel value="activity">
            <Text>Activity panel.</Text>
          </TabPanel>
          <TabPanel value="settings">
            <Text>Settings panel.</Text>
          </TabPanel>
        </Tabs>
        <Text color="muted">Selected: {value}</Text>
      </Stack>
    );
  },
};

export const ForcedColors: Story = { ...Default, parameters: { forcedColors: true } };

// style-check keep: MAV-218 names this story RTL, an initialism like the others in the catalog.
// style-check keep: RTL is an initialism and keeps one case; the story id and name stay "RTL".
export const RTL: Story = {
  ...Default,
  decorators: [
    // Typed by hand: TypeScript doesn't infer this decorator's parameter here (TS7006 under pnpm typecheck).
    (Story: ComponentType) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
};

// Plain `StoryObj`, so composeStory can type it in Tabs.browser.test.tsx: see WithoutJSLinks.
export const Hover: StoryObj = {
  render: () => (
    <Tabs defaultValue="one">
      <TabList>
        <Tab value="two" data-hover>
          Activity
        </Tab>
        <Tab value="one">Overview</Tab>
      </TabList>
      <TabPanel value="one">
        <Text>First panel.</Text>
      </TabPanel>
      <TabPanel value="two">
        <Text>Second panel.</Text>
      </TabPanel>
    </Tabs>
  ),
  parameters: { state: 'data-hover' },
};

export const Focus: Story = {
  render: () => (
    <Tabs defaultValue="one">
      <TabList>
        <Tab value="one" data-focus-visible>
          Overview
        </Tab>
        <Tab value="two">Activity</Tab>
      </TabList>
      <TabPanel value="one">
        <Text>First panel.</Text>
      </TabPanel>
      <TabPanel value="two">
        <Text>Second panel.</Text>
      </TabPanel>
    </Tabs>
  ),
  parameters: { state: 'data-focus-visible' },
};

export const Overflow: Story = {
  render: () => (
    // sizes-55 is narrower than the eight tabs, so the list scrolls at any viewport.
    <Tabs defaultValue="Overview" style={{ maxWidth: 'var(--beckui--sizes-55)' }}>
      <TabList aria-label="Project">
        {[
          'Overview',
          'Activity',
          'Members',
          'Billing',
          'Usage',
          'Security',
          'Integrations',
          'Settings',
        ].map((name) => (
          <Tab key={name} value={name}>
            {name}
          </Tab>
        ))}
      </TabList>
      {[
        'Overview',
        'Activity',
        'Members',
        'Billing',
        'Usage',
        'Security',
        'Integrations',
        'Settings',
      ].map((name) => (
        <TabPanel key={name} value={name}>
          <Text>{name} panel.</Text>
        </TabPanel>
      ))}
    </Tabs>
  ),
};

// This story and the next render no Tabs, so they take plain `StoryObj`: TabsProps' value union keeps
// composeStory from typing them in Tabs.browser.test.tsx.
export const WithoutJSLinks: StoryObj = {
  render: () => (
    <Stack gap="lg">
      <Box as="nav" aria-label="Project">
        <List marker="none">
          <ListItem>
            <Link href="#project-overview">Overview</Link>
          </ListItem>
          <ListItem>
            <Link href="#project-activity">Activity</Link>
          </ListItem>
          <ListItem>
            <Link href="#project-settings">Settings</Link>
          </ListItem>
        </List>
      </Box>
      <Stack as="section" id="project-overview" gap="xs">
        <Heading as="h3" size="md">
          Overview
        </Heading>
        <Text>Overview section.</Text>
      </Stack>
      <Stack as="section" id="project-activity" gap="xs">
        <Heading as="h3" size="md">
          Activity
        </Heading>
        <Text>Activity section.</Text>
      </Stack>
      <Stack as="section" id="project-settings" gap="xs">
        <Heading as="h3" size="md">
          Settings
        </Heading>
        <Text>Settings section.</Text>
      </Stack>
    </Stack>
  ),
};

export const WithoutJSDetails: StoryObj = {
  render: () => (
    // details and summary are semantics Becket has no component for; the same name makes them exclusive.
    <Stack gap="sm">
      <details name="project" open>
        <summary>
          <Text as="span">Overview</Text>
        </summary>
        <Text>Overview section.</Text>
      </details>
      <details name="project">
        <summary>
          <Text as="span">Activity</Text>
        </summary>
        <Text>Activity section.</Text>
      </details>
      <details name="project">
        <summary>
          <Text as="span">Settings</Text>
        </summary>
        <Text>Settings section.</Text>
      </details>
    </Stack>
  ),
};
