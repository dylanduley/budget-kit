import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';

import styles from './PageHeader.module.css';

export interface PageHeaderProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'title'> {
  /** Rendered as the page's h1. */
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions, className, ...rest }: PageHeaderProps): ReactElement {
  return (
    <div {...rest} className={className ? `${styles.root} ${className}` : styles.root}>
      <div className={styles.text}>
        <h1 className={styles.title}>{title}</h1>
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
      </div>
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  );
}
