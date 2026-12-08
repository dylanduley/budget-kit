import type { Meta, StoryObj } from '@storybook/react-vite';

import { DownloadButton } from './DownloadButton';

const meta = {
  title: 'Components/DownloadButton',
  component: DownloadButton,
  args: {
    children: 'Export CSV',
    variant: 'secondary',
    filename: 'expenses.csv',
    mimeType: 'text/csv',
    getContent: () => 'date,amount\n2026-11-01,1500.00\n',
  },
  parameters: {
    docs: {
      description: {
        component: 'A Button that saves generated text as a file. The content is built on click, so it is always current.',
      },
    },
  },
} satisfies Meta<typeof DownloadButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
