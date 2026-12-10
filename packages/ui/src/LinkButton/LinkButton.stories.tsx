import type { Meta, StoryObj } from '@storybook/react-vite';

import { Icon } from '../Icon/Icon';
import { LinkButton } from './LinkButton';

const meta = {
  title: 'Components/LinkButton',
  component: LinkButton,
  args: { href: '#plan', children: 'Go to Plan' },
  parameters: {
    docs: {
      description: {
        component:
          'A link styled as a Button. Use it for calls to action that go to another page: it is announced as a link, works with middle-click and Open in new tab, and takes a `linkComponent` such as next/link for client-side routing. Use Button for actions that change something on the current page.',
      },
    },
  },
} satisfies Meta<typeof LinkButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary', children: 'See all' } };
export const WithIcon: Story = {
  args: {
    variant: 'ghost',
    children: (
      <>
        See all
        <Icon name="arrow-right" size={18} />
      </>
    ),
  },
};
