import type { Meta, StoryObj } from '@storybook/react-vite';

import { Panel } from './Panel';

const meta = {
  title: 'Layout/Panel',
  component: Panel,
  args: { children: <p style={{ margin: 0 }}>Rent · Planned $1,600.00</p> },
  parameters: {
    docs: {
      description: {
        component: 'A lightly shaded box that groups related controls, for example one category row on the Plan page. Use `as="li"` inside a list.',
      },
    },
  },
} satisfies Meta<typeof Panel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const AsListItems: Story = {
  render: () => (
    <ul style={{ display: 'grid', gap: 12, padding: 0, listStyle: 'none' }}>
      <Panel as="li">Rent</Panel>
      <Panel as="li">Groceries</Panel>
    </ul>
  ),
};
