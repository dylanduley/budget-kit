import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../Button/Button';
import { EmptyState } from './EmptyState';

const meta = {
  title: 'Components/EmptyState',
  component: EmptyState,
  args: {
    title: 'No expenses yet',
    description: 'Add your first expense to see where your money goes.',
    icon: 'wallet',
  },
  parameters: {
    docs: { description: { component: 'A placeholder for an empty list or page, with an optional call to action.' } },
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithAction: Story = { args: { action: <Button>Add expense</Button> } };
