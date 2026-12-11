import type { Meta, StoryObj } from '@storybook/react';
import { type ComponentType, useState } from 'react';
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

export const Hover: Story = {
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
