import type { Meta, StoryObj } from '@storybook/react-vite';

import { SwatchDot } from './SwatchDot';

const meta = {
  title: 'Components/SwatchDot',
  component: SwatchDot,
  args: { colorIndex: 0 },
  parameters: {
    docs: {
      description: {
        component: 'A decorative dot in a chart colour, used to match a list row to its chart segment. Hidden from screen readers.',
      },
    },
  },
} satisfies Meta<typeof SwatchDot>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Palette: Story = {
  render: () => (
    <p style={{ display: 'flex', gap: 8 }}>
      {[0, 1, 2, 3, 4, 5, 6, 7, null].map((i) => (
        <SwatchDot key={String(i)} colorIndex={i} />
      ))}
      <span>Chart palette</span>
    </p>
  ),
};
