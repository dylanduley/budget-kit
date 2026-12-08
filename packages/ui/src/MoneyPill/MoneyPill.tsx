import type { ComponentPropsWithRef, ReactElement } from 'react';

import styles from './MoneyPill.module.css';

export type MoneyPillTone = 'positive' | 'zero' | 'warning' | 'negative';

export interface MoneyPillProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  /** The formatted amount. The sign or nearby text must carry the meaning, not the colour alone. */
  children: string;
  tone?: MoneyPillTone;
}

/** A rounded amount, coloured by state: YNAB's "Available" bubble. */
export function MoneyPill({ children, tone = 'zero', className, ...rest }: MoneyPillProps): ReactElement {
  return (
    <span
      {...rest}
      data-tone={tone}
      className={className ? `${styles.pill} ${className}` : styles.pill}
    >
      {children}
    </span>
  );
}
