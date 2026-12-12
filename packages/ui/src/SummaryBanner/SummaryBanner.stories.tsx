import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../Button/Button';
import { SummaryBanner } from './SummaryBanner';

const meta = {
  title: 'Components/SummaryBanner',
  component: SummaryBanner,
  args: {
    label: 'Ready to assign',
    value: '$930.00',
    description: 'Not assigned to a category yet.',
    tone: 'positive',
  },
  parameters: {
    docs: {
      description: {
        component:
          'The headline figure of a page, such as money still to assign. It is a region named by its label. The tone colours the whole banner, so the description must say in words what the colour means.',
      },
    },
  },
} satisfies Meta<typeof SummaryBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Positive: Story = { args: { action: <Button variant="secondary">Assign money</Button> } };
export const Zero: Story = { args: { tone: 'zero', value: '$0.00', description: 'All of your income is assigned to categories.' } };
export const Negative: Story = {
  args: { tone: 'negative', value: '-$120.00', description: "You've planned $120.00 more than your income. Lower a category to fix it." },
};
export const Neutral: Story = { args: { tone: 'neutral', value: 'Not set', description: 'Enter your monthly income to get started.' } };
