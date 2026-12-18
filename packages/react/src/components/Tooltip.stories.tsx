import type { Meta, StoryObj } from '@storybook/react';
import { Box } from './Box';
import { Button } from './Button';
import { Icon } from './Icon';
import { HStack } from './Stack';
import { Tooltip, type TooltipProps } from './Tooltip';

const meta: Meta<typeof Tooltip> = {
  tags: ['status:beta', 'runtime:enhanced'],
  title: 'Overlays/Tooltip',
  component: Tooltip,
  argTypes: {
    placement: {
      control: { type: 'select' },
      options: ['top', 'bottom', 'left', 'right'],
    },
    delayMs: { control: { type: 'number' } },
    disabled: { control: { type: 'boolean' } },
    content: { control: { type: 'text' } },
    defaultOpen: { control: { type: 'boolean' } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Accessibility: WCAG 1.4.13. The tip stays open while the pointer moves from the trigger onto it (100ms grace), and while the trigger is hovered or focused through scroll and resize, where it follows the trigger. Escape closes only the tip, even inside a Dialog or Drawer; a second Escape closes the Dialog. The tip is a `popover="manual"` span right after its trigger, in the server HTML too, closed, so `aria-describedby` on the trigger resolves before any JS runs and before the delay has passed. Open, it sits in the top layer, above a Dialog, and takes the theme of the trigger\'s `data-theme` region. CSS anchor positioning places it where the browser has it; elsewhere it is placed in JS. `open`, `defaultOpen` and `onOpenChange` control it; `className` and `id` go on the tip. RTL: inside `dir="rtl"` the text aligns to the start. `placement="left"` and `"right"` stay physical: they mean the screen side, not the inline side.',
      },
      withoutJS:
        'Without JS, the tip never shows. It is in the server HTML and the trigger\'s `aria-describedby` names it, so a screen reader still reads it, but nothing opens on hover or focus. When the hint has to reach everyone before JS loads, show it as visible helper text next to the control (`helperText` on a `TextField`, or `Text color="muted"`). The native `title` attribute shows on hover with no JS, but never on keyboard focus or touch, so use it only for a hint nobody needs.',
    },
    controls: { include: ['placement', 'delayMs', 'disabled', 'content', 'defaultOpen'] },
  },
};
export default meta;

type Story = StoryObj<TooltipProps>;

export const Default: Story = {
  args: {
    content: 'Short glossary hint.',
    placement: 'top',
    delayMs: 200,
    disabled: false,
  },
  render: (args: TooltipProps) => (
    <HStack gap="md" align="center" style={{ padding: '4rem' }}>
      <Tooltip {...args}>
        <Button size="sm" variant="outline">
          Hover me
        </Button>
      </Tooltip>
    </HStack>
  ),
};

export const Open: Story = { ...Default, args: { ...Default.args, defaultOpen: true } };

export const ForcedColors: Story = { ...Open, parameters: { forcedColors: true } };

export const ThemeScope: Story = {
  render: () => (
    <div
      data-theme="dark"
      // `html body` is the only place Becket paints a background, so the page and the region each paint their own from the theme variables; tokens only, as no Box prop sets the text color.
      style={{
        background: 'var(--beckui--colors-background)',
        color: 'var(--beckui--colors-text)',
        padding: 'var(--beckui--spacing-lg)',
      }}
    >
      <div
        data-theme="light"
        data-testid="region"
        style={{
          background: 'var(--beckui--colors-background)',
          color: 'var(--beckui--colors-text)',
          padding: 'var(--beckui--spacing-2xl)',
        }}
      >
        <Tooltip content="Short glossary hint." defaultOpen>
          <Button size="sm" variant="outline">
            Hover me
          </Button>
        </Tooltip>
      </div>
    </div>
  ),
};

export const Placements: Story = {
  render: () => (
    <HStack gap="lg" align="center" style={{ padding: '5rem', flexWrap: 'wrap' }}>
      {/* as const: `placement` takes these literals, not any string. */}
      {(['top', 'bottom', 'left', 'right'] as const).map((placement) => (
        <Tooltip key={placement} content={`Placement: ${placement}`} placement={placement}>
          <Button size="sm" variant="neutral">
            {placement}
          </Button>
        </Tooltip>
      ))}
    </HStack>
  ),
};

export const IconTrigger: Story = {
  args: {
    content: 'More information',
    placement: 'top',
    delayMs: 200,
    disabled: false,
  },
  render: (args: TooltipProps) => (
    <Box padding="xl">
      <Tooltip {...args}>
        <Icon aria-label="Info">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5M12 8h.01" />
          </svg>
        </Icon>
      </Tooltip>
    </Box>
  ),
};

// style-check keep: MAV-218 names this story RTL, an initialism like the others in the catalog.
// style-check keep: RTL is an initialism and keeps one case; the story id and name stay "RTL".
export const RTL: Story = {
  ...Open,
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
};
