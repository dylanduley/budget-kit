import { useId, type ComponentPropsWithRef, type ReactElement, type ReactNode } from 'react';

import styles from './SummaryBanner.module.css';

export type SummaryBannerTone = 'positive' | 'zero' | 'negative' | 'neutral';

export interface SummaryBannerProps extends Omit<ComponentPropsWithRef<'section'>, 'children' | 'title'> {
  /** Also names the region. */
  label: string;
  value: string;
  /** Say in words what the tone colour means. */
  description?: string;
  tone?: SummaryBannerTone;
  action?: ReactNode;
}

export function SummaryBanner({
  label,
  value,
  description,
  tone = 'neutral',
  action,
  className,
  ...rest
}: SummaryBannerProps): ReactElement {
  const labelId = useId();
  return (
    <section
      {...rest}
      aria-labelledby={labelId}
      data-tone={tone}
      className={className ? `${styles.banner} ${className}` : styles.banner}
    >
      <div className={styles.text}>
        <h2 id={labelId} className={styles.label}>
          {label}
        </h2>
        <p data-part="value" className={styles.value}>
          {value}
        </p>
        {description ? (
          <p data-part="description" className={styles.description}>
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        <div data-part="action" className={styles.action}>
          {action}
        </div>
      ) : null}
    </section>
  );
}
