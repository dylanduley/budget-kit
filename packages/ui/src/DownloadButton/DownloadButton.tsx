'use client';

import type { ReactElement } from 'react';

import { Button, type ButtonProps } from '../Button/Button';

export interface DownloadButtonProps extends Omit<ButtonProps, 'onClick' | 'type'> {
  /** File name the browser saves, such as "expenses-2026-11.csv". */
  filename: string;
  mimeType: string;
  /** Called on click, so the file always holds the latest data. */
  getContent: () => string;
}

/** A button that saves generated text (CSV, JSON) as a file. */
export function DownloadButton({ filename, mimeType, getContent, ...rest }: DownloadButtonProps): ReactElement {
  function handleClick(): void {
    const blob = new Blob([getContent()], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revoke on the next tick so the download has started.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return <Button {...rest} onClick={handleClick} />;
}
