import type { ComponentPropsWithRef } from 'react';

import { Icon, type IconName } from '../Icon/Icon';
import styles from './Stat.module.css';

export type StatTone = 'good' | 'bad' | 'neutral';
export type StatVariant = 'plain' | 'tile';

export interface StatProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  label: string;
  value: string;
  change?: string;
  tone?: StatTone;
  /** 'tile' draws the stat as a filled tile with room for an icon. Default 'plain'. */
  variant?: StatVariant;
  /** Decorative icon shown in a tile. */
  icon?: IconName;
}

export function Stat({ label, value, change, tone = 'neutral', variant = 'plain', icon, className, ...rest }: StatProps) {
  const rootClass = className ? `${styles.stat} ${className}` : styles.stat;

  return (
    <div {...rest} className={rootClass} data-tone={tone} data-variant={variant}>
      <p data-part="label" className={styles.label}>
        {icon ? <Icon name={icon} size={16} className={styles.icon} /> : null}
        {label}
      </p>
      <p data-part="value" className={styles.value}>
        {value}
      </p>
      {change !== undefined && (
        <p data-part="change" className={styles.change}>
          {tone !== 'neutral' && (
            <span data-part="tone-marker" aria-hidden="true" className={styles.marker}>
              {tone === 'good' ? '✓' : '!'}
            </span>
          )}
          {tone !== 'neutral' && (
            <span data-part="tone-text" className={styles.toneText}>
              {tone === 'good' ? 'Good: ' : 'Bad: '}
            </span>
          )}
          {change}
        </p>
      )}
    </div>
  );
}
