import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../Button/Button';
import { PageHeader } from './PageHeader';

const meta = {
  title: 'Layout/PageHeader',
  component: PageHeader,
  args: { title: 'Overview', subtitle: 'November 2026' },
  parameters: {
    docs: { description: { component: "The top of a page: its one h1, a subtitle and the page's actions." } },
  },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithActions: Story = { args: { actions: <Button variant="secondary">Export</Button> } };
