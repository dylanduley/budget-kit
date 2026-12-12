import type { ComponentPropsWithRef, ReactElement } from 'react';

import styles from './MoneyPill.module.css';

export type MoneyPillTone = 'positive' | 'zero' | 'warning' | 'negative';

export interface MoneyPillProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  /** Formatted amount. Don't rely on the colour alone: show a minus sign or a label nearby. */
  children: string;
  tone?: MoneyPillTone;
}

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
