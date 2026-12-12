'use client';

import type { ReactElement } from 'react';

import { Card, DownloadButton, Icon } from '@budget-kit/ui';

import { serializeBook } from '@/state/storage';
import { useBudget } from '@/state/BudgetProvider';

export function BackupCard(): ReactElement | null {
  const budget = useBudget();
  if (budget.status !== 'ready') return null;
  const { book, today } = budget;

  return (
    <Card
      title="Back up your data"
      description="Your budget is saved only in this browser. Download a copy of every month as a JSON file."
    >
      <DownloadButton
        className="self-start"
        variant="secondary"
        filename={`budget-kit-backup-${today}.json`}
        mimeType="application/json"
        getContent={() => serializeBook(book)}
        disabled={book.months.length === 0}
      >
        <Icon name="download" size={18} />
        Download backup
      </DownloadButton>
    </Card>
  );
}
