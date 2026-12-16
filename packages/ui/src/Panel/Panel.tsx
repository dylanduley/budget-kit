import type { ElementType, ReactElement, ReactNode } from 'react';

import styles from './Panel.module.css';

export interface PanelProps {
  /** The element to render, such as 'li' inside a list. Default 'div'. */
  as?: 'div' | 'li' | 'section';
  className?: string;
  children: ReactNode;
}

/** A lightly shaded box that groups related controls, such as one row of a list. */
export function Panel({ as = 'div', className, children }: PanelProps): ReactElement {
  const Element: ElementType = as;
  return <Element className={className ? `${styles.panel} ${className}` : styles.panel}>{children}</Element>;
}
