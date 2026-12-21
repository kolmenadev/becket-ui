import type { Meta, StoryObj } from '@storybook/react';
import { table as tableRecipe } from '@becket-ui/tokens/recipes';
import { Stack } from './Stack';
import {
  Table,
  TableCaption,
  TableContainer,
  Tbody,
  Td,
  Tfoot,
  Th,
  Thead,
  Tr,
  type TableProps,
} from './Table';

const meta: Meta<typeof Table> = {
  tags: ['status:beta', 'runtime:optional'],
  title: 'Data Display/Table',
  component: Table,
  args: { size: 'md' },
  argTypes: {
    size: { control: { type: 'select' }, options: tableRecipe.variantMap.size },
  },
  parameters: {
    docs: {
      description: {
        component:
          'RTL: inside `dir="rtl"` headers and captions align to the start, on the right, and `align="end"` cells sit on the left.',
      },
    },
    controls: { include: ['size'] },
  },
};
export default meta;

type Story = StoryObj<TableProps>;

export const Default: Story = {
  render: (args: TableProps) => (
    <Table {...args}>
      <TableCaption>Semantic table markup. Aliases: Thead, Tbody, Tr, Th, Td.</TableCaption>
      <Thead>
        <Tr>
          <Th>Name</Th>
          <Th>Status</Th>
          <Th align="end">Count</Th>
        </Tr>
      </Thead>
      <Tbody>
        <Tr>
          <Td>Alpha</Td>
          <Td>Open</Td>
          <Td align="end">40</Td>
        </Tr>
        <Tr>
          <Td>Beta</Td>
          <Td>Closed</Td>
          <Td align="end">12</Td>
        </Tr>
      </Tbody>
      <Tfoot>
        <Tr>
          <Th scope="row" colSpan={2}>
            Total
          </Th>
          <Td align="end">52</Td>
        </Tr>
      </Tfoot>
    </Table>
  ),
};

export const Sizes: Story = {
  render: () => (
    <Stack gap="lg">
      <Table size="sm">
        <Thead>
          <Tr>
            <Th>Small</Th>
            <Th>Count</Th>
          </Tr>
        </Thead>
        <Tbody>
          <Tr>
            <Td>Alpha</Td>
            <Td>4</Td>
          </Tr>
        </Tbody>
      </Table>
      <Table size="md">
        <Thead>
          <Tr>
            <Th>Medium</Th>
            <Th>Count</Th>
          </Tr>
        </Thead>
        <Tbody>
          <Tr>
            <Td>Beta</Td>
            <Td>12</Td>
          </Tr>
        </Tbody>
      </Table>
    </Stack>
  ),
};

export const Overflow: Story = {
  render: (args: TableProps) => (
    // sizes-55 is narrower than the six columns can wrap to, so the container scrolls at any viewport.
    <TableContainer aria-label="Invoices" style={{ maxWidth: 'var(--beckui--sizes-55)' }}>
      <Table {...args}>
        <Thead>
          <Tr>
            <Th>Invoice</Th>
            <Th>Customer</Th>
            <Th>Issued</Th>
            <Th>Due</Th>
            <Th>Status</Th>
            <Th>Amount</Th>
          </Tr>
        </Thead>
        <Tbody>
          <Tr>
            <Td>1042</Td>
            <Td>Northwind</Td>
            <Td>December</Td>
            <Td>January</Td>
            <Td>Overdue</Td>
            <Td>4,200.00</Td>
          </Tr>
          <Tr>
            <Td>1043</Td>
            <Td>Contoso</Td>
            <Td>December</Td>
            <Td>February</Td>
            <Td>Paid</Td>
            <Td>860.00</Td>
          </Tr>
        </Tbody>
      </Table>
    </TableContainer>
  ),
};

export const ForcedColors: Story = { ...Overflow, parameters: { forcedColors: true } };

// style-check keep: MAV-218 names this story RTL, an initialism like the others in the catalog.
// style-check keep: RTL is an initialism and keeps one case; the story id and name stay "RTL".
export const RTL: Story = {
  ...Default,
  decorators: [
    (Story) => (
      <div dir="rtl">
        <Story />
      </div>
    ),
  ],
};
