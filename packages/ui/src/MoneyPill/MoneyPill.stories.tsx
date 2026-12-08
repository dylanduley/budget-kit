import type { Meta, StoryObj } from '@storybook/react-vite';

import { MoneyPill } from './MoneyPill';

const meta = {
  title: 'Components/MoneyPill',
  component: MoneyPill,
  args: { children: '$317.53', tone: 'positive' },
  parameters: {
    docs: {
      description: {
        component:
          'An amount in a coloured bubble, for money still available in a category. Green has money left, grey is zero, amber is nearly spent and red is overspent; a minus sign shows overspending without relying on colour.',
      },
    },
  },
} satisfies Meta<typeof MoneyPill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Positive: Story = {};
export const Zero: Story = { args: { children: '$0.00', tone: 'zero' } };
export const Warning: Story = { args: { children: '$4.20', tone: 'warning' } };
export const Negative: Story = { args: { children: '-$12.35', tone: 'negative' } };
