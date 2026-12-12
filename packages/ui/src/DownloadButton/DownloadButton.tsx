'use client';

import type { ReactElement } from 'react';

import { Button, type ButtonProps } from '../Button/Button';

export interface DownloadButtonProps extends Omit<ButtonProps, 'onClick' | 'type'> {
  filename: string;
  mimeType: string;
  /** Called on click, so the file has the latest data. */
  getContent: () => string;
}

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
    // Revoking straight away can cancel the download in some browsers.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return <Button {...rest} onClick={handleClick} />;
}
