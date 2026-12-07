import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Button } from './Button';
import { Card, CardBody, CardHeader, CardTitle } from './Card';
import { Dialog } from './Dialog';
import { Stack } from './Stack';
import { Tab, TabList, TabPanel, Tabs } from './Tabs';
import { Text } from './Text';
import { TextField } from './TextField';

const meta: Meta<{ page: 'light' | 'dark'; region: 'light' | 'dark' }> = {
  tags: ['status:beta', 'runtime:none'],
  // style-check keep: MAV-198 sets this title; the theme scope isn't one component, so it has no group of its own.
  title: 'Foundations/Theme scope',
  parameters: { controls: { disable: true } },
  render: function ThemeScopeDemo({ page, region }) {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    return (
      <div
        data-theme={page}
        // `html body` is the only place Becket paints a background, so the page and the region each paint their own from the theme variables; tokens only, as no Box prop sets the text color.
        style={{
          background: 'var(--beckui--colors-background)',
          color: 'var(--beckui--colors-text)',
          padding: 'var(--beckui--spacing-lg)',
        }}
      >
        <Stack gap="lg">
          <Text>Page: {page}</Text>
          <div
            data-theme={region}
            data-testid="region"
            style={{
              background: 'var(--beckui--colors-background)',
              color: 'var(--beckui--colors-text)',
              padding: 'var(--beckui--spacing-lg)',
            }}
          >
            <Stack gap="md" align="start">
              <Text>Region: {region}</Text>
              <Button variant="primary">Save</Button>
              <Card>
                <CardHeader>
                  <CardTitle>Card</CardTitle>
                </CardHeader>
                <CardBody>
                  <Text>Card body.</Text>
                </CardBody>
              </Card>
              <TextField label="Name" defaultValue="Ada" />
              <Tabs defaultValue="one">
                <TabList aria-label="Region tabs">
                  <Tab value="one">One</Tab>
                  <Tab value="two">Two</Tab>
                </TabList>
                <TabPanel value="one">
                  <Text>First panel.</Text>
                </TabPanel>
                <TabPanel value="two">
                  <Text>Second panel.</Text>
                </TabPanel>
              </Tabs>
              <Button variant="outline" onClick={() => setIsDialogOpen(true)}>
                Open dialog
              </Button>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen} title="Dialog">
                <Text>Dialogs render in the top layer, under the page theme.</Text>
              </Dialog>
            </Stack>
          </div>
        </Stack>
      </div>
    );
  },
};
export default meta;

export const DarkRegionInLightPage: StoryObj<typeof meta> = {
  args: { page: 'light', region: 'dark' },
};

export const LightRegionInDarkPage: StoryObj<typeof meta> = {
  args: { page: 'dark', region: 'light' },
};
