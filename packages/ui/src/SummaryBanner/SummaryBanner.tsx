import { useId, type ComponentPropsWithRef, type ReactElement, type ReactNode } from 'react';

import styles from './SummaryBanner.module.css';

export type SummaryBannerTone = 'positive' | 'zero' | 'negative' | 'neutral';

export interface SummaryBannerProps extends Omit<ComponentPropsWithRef<'section'>, 'children' | 'title'> {
  /** What the figure is, such as "Ready to assign". Names the region. */
  label: string;
  /** The formatted figure. */
  value: string;
  /** One sentence saying what the figure means and what to do. Carries the meaning that the colour shows. */
  description?: string;
  /** positive: money to give a job; zero: all done; negative: over-assigned; neutral: not set up. */
  tone?: SummaryBannerTone;
  /** Controls shown on the right, such as a link to the Plan page. */
  action?: ReactNode;
}

/** A prominent headline figure, like YNAB's "Ready to Assign". */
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
