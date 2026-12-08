import type { Meta, StoryObj } from '@storybook/react-vite';

import { DonutChart } from './DonutChart';

const meta = {
  title: 'Charts/DonutChart',
  component: DonutChart,
  args: {
    label: 'Spending by category',
    centerValue: '$1,694.82',
    centerLabel: 'spent',
    segments: [
      { id: 'rent', label: 'Rent', value: 150000, valueText: '$1,500.00' },
      { id: 'groceries', label: 'Groceries', value: 8247, valueText: '$82.47' },
      { id: 'eating', label: 'Eating out', value: 11235, valueText: '$112.35' },
    ],
  },
  parameters: {
    docs: {
      description: {
        component:
          'A ring chart of parts of a whole, with a legend that lists every label, amount and share. The ring is decorative; the legend and the hidden caption carry the data for screen readers.',
      },
    },
  },
} satisfies Meta<typeof DonutChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { segments: [], centerValue: '$0.00', emptyText: 'No spending yet.' } };
