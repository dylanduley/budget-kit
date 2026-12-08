import type { Meta, StoryObj } from '@storybook/react-vite';

import { ICON_NAMES, Icon } from './Icon';

const meta = {
  title: 'Components/Icon',
  component: Icon,
  args: { name: 'overview' },
  parameters: {
    docs: {
      description: {
        component:
          'A small line icon drawn in the current text colour. Icons are decorative and hidden from screen readers, so always pair one with visible text or an accessible name on its control.',
      },
    },
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllIcons: Story = {
  render: () => (
    <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 8rem)', gap: 16, listStyle: 'none', padding: 0 }}>
      {ICON_NAMES.map((name) => (
        <li key={name} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon name={name} />
          <span>{name}</span>
        </li>
      ))}
    </ul>
  ),
};
