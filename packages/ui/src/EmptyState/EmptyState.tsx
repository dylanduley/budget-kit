import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';

import { Icon, type IconName } from '../Icon/Icon';
import styles from './EmptyState.module.css';

export interface EmptyStateProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'title'> {
  title: string;
  description?: string;
  icon?: IconName;
  /** A call to action, such as a Button. */
  action?: ReactNode;
}

/** A friendly placeholder for a list or page with nothing in it yet. */
export function EmptyState({ title, description, icon, action, className, ...rest }: EmptyStateProps): ReactElement {
  return (
    <div {...rest} className={className ? `${styles.root} ${className}` : styles.root}>
      {icon ? (
        <span className={styles.badge}>
          <Icon name={icon} size={24} />
        </span>
      ) : null}
      <p className={styles.title}>{title}</p>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
