import type { ComponentPropsWithRef, ReactElement } from 'react';

import { Icon } from '../Icon/Icon';
import styles from './Steps.module.css';

export type StepStatus = 'done' | 'current' | 'upcoming';

export interface StepItem {
  title: string;
  description?: string;
  status: StepStatus;
}

export interface StepsProps extends Omit<ComponentPropsWithRef<'ol'>, 'children'> {
  steps: StepItem[];
}

const STATUS_TEXT: Record<StepStatus, string> = {
  done: 'Done',
  current: 'Current step',
  upcoming: 'Not started',
};

/** Numbered progress through a fixed sequence. Not interactive: steps are not checkboxes. */
export function Steps({ steps, className, ...rest }: StepsProps): ReactElement {
  return (
    // eslint-disable-next-line jsx-a11y/no-redundant-roles
    <ol {...rest} role="list" className={className ? `${styles.list} ${className}` : styles.list}>
      {steps.map((step, index) => (
        <li
          key={step.title}
          className={styles.item}
          data-status={step.status}
          aria-current={step.status === 'current' ? 'step' : undefined}
        >
          <span className={styles.marker} aria-hidden="true">
            {step.status === 'done' ? <Icon name="check" size={16} /> : index + 1}
          </span>
          <div className={styles.content}>
            <p className={styles.title}>
              {step.title}
              <span className={styles.srOnly}> ({STATUS_TEXT[step.status]})</span>
            </p>
            {step.description ? <p className={styles.description}>{step.description}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
