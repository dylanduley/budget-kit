import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { NavBar } from '../NavBar/NavBar';
import { AppFrame } from './AppFrame';

const meta = {
  title: 'Layout/AppFrame',
  component: AppFrame,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The page frame: the banner as a dark sidebar beside `<main>` on wide screens, and as a top bar on phones. Library components placed in the sidebar switch to their inverse colours automatically.',
      },
    },
  },
  args: {
    brand: 'Budget Kit',
    action: <Button>Add expense</Button>,
    sidebar: (
      <>
        <NavBar
          label="Main"
          variant="sidebar"
          currentHref="/"
          items={[
            { href: '/', label: 'Overview', icon: 'overview' },
            { href: '/spending', label: 'Spending', icon: 'spending' },
            { href: '/plan', label: 'Plan', icon: 'plan' },
            { href: '/history', label: 'History', icon: 'history' },
          ]}
        />
      </>
    ),
    children: (
      <Card title="Overview">
        <p style={{ margin: 0 }}>Page content goes here.</p>
      </Card>
    ),
  },
} satisfies Meta<typeof AppFrame>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
