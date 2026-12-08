import type { Meta, StoryObj } from '@storybook/react-vite';

import { BarChart } from './BarChart';

const meta = {
  title: 'Charts/BarChart',
  component: BarChart,
  args: {
    label: 'Income and spending by month',
    series: [
      { name: 'Income', colorIndex: 1 },
      { name: 'Spent', colorIndex: 0 },
    ],
    groups: [
      { id: '2026-10', label: 'Oct', values: [300000, 349482], valueTexts: ['$3,000.00', '$3,494.82'] },
      { id: '2026-11', label: 'Nov', values: [320000, 169482], valueTexts: ['$3,200.00', '$1,694.82'] },
    ],
  },
  parameters: {
    docs: {
      description: {
        component:
          'Grouped vertical bars for comparing a few series across periods. The bars are hidden from screen readers; a hidden list reads every value instead, so pair it with a table when people need to compare figures exactly.',
      },
    },
  },
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { groups: [] } };
