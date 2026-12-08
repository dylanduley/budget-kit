import type { ComponentPropsWithRef, ReactElement } from 'react';

import styles from './SwatchDot.module.css';

export const SWATCH_COUNT = 8;

export interface SwatchDotProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  /** Position in the chart palette; wraps after 8. null uses the neutral "other" colour. */
  colorIndex: number | null;
}

export function swatchColor(colorIndex: number | null): string {
  if (colorIndex === null || !Number.isInteger(colorIndex) || colorIndex < 0) return 'var(--bk-chart-other)';
  return `var(--bk-chart-${(colorIndex % SWATCH_COUNT) + 1})`;
}

/** A small decorative colour dot that ties a row to its chart segment. */
export function SwatchDot({ colorIndex, className, ...rest }: SwatchDotProps): ReactElement {
  return (
    <span
      {...rest}
      aria-hidden="true"
      className={className ? `${styles.dot} ${className}` : styles.dot}
      style={{ background: swatchColor(colorIndex) }}
    />
  );
}
