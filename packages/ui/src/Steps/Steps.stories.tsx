import type { Meta, StoryObj } from '@storybook/react-vite';

import { Steps } from './Steps';

const meta = {
  title: 'Components/Steps',
  component: Steps,
  args: {
    steps: [
      { title: 'Add your monthly income', description: 'What you expect to earn this month.', status: 'done' },
      { title: 'Add the categories you spend on', description: 'Rent, groceries and so on.', status: 'current' },
      { title: 'Record your first expense', description: 'Use Add expense each time you spend money.', status: 'upcoming' },
    ],
  },
  parameters: {
    docs: {
      description: {
        component:
          'Numbered progress through a fixed sequence, such as a setup checklist. Steps are not interactive, so they use numbers and a joining line rather than checkboxes. The current step has `aria-current="step"`, and each step\'s status is also given in hidden text.',
      },
    },
  },
} satisfies Meta<typeof Steps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
