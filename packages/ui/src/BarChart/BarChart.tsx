import type { ComponentPropsWithRef, ReactElement } from 'react';

import { SwatchDot, swatchColor } from '../SwatchDot/SwatchDot';
import styles from './BarChart.module.css';

export interface BarSeries {
  name: string;
  /** Palette position; null for the neutral colour. */
  colorIndex: number | null;
}

export interface BarGroup {
  id: string;
  label: string;
  /** One non-negative number per series, in series order. */
  values: number[];
  /** The values as people should read them, in series order. */
  valueTexts: string[];
}

export interface BarChartProps extends Omit<ComponentPropsWithRef<'figure'>, 'children'> {
  /** Names the chart, such as "Income and spending by month". */
  label: string;
  series: BarSeries[];
  groups: BarGroup[];
  emptyText?: string;
}

/** Grouped vertical bars. The bars are decorative; a visually hidden list carries every value. */
export function BarChart({
  label,
  series,
  groups,
  emptyText = 'Nothing to show yet.',
  className,
  ...rest
}: BarChartProps): ReactElement {
  const max = Math.max(0, ...groups.flatMap((group) => group.values.filter((v) => Number.isFinite(v))));

  return (
    <figure {...rest} className={className ? `${styles.root} ${className}` : styles.root}>
      <figcaption className={styles.caption}>
        <span className={styles.srOnly}>{label}</span>
        {/* eslint-disable-next-line jsx-a11y/no-redundant-roles */}
        <ul role="list" className={styles.legend} aria-hidden="true">
          {series.map((s) => (
            <li key={s.name} className={styles.legendItem}>
              <SwatchDot colorIndex={s.colorIndex} />
              {s.name}
            </li>
          ))}
        </ul>
      </figcaption>
      {groups.length === 0 || max === 0 ? (
        <p className={styles.empty}>{emptyText}</p>
      ) : (
        <>
          <div className={styles.plot} aria-hidden="true">
            {groups.map((group) => (
              <div key={group.id} className={styles.group}>
                <div className={styles.bars}>
                  {series.map((s, i) => {
                    const value = group.values[i] ?? 0;
                    const height = value > 0 ? Math.max((value / max) * 100, 1.5) : 0;
                    return (
                      <span
                        key={s.name}
                        className={styles.bar}
                        style={{ height: `${height}%`, background: swatchColor(s.colorIndex) }}
                      />
                    );
                  })}
                </div>
                <span className={styles.groupLabel}>{group.label}</span>
              </div>
            ))}
          </div>
          {/* eslint-disable-next-line jsx-a11y/no-redundant-roles */}
          <ul role="list" className={styles.srOnly}>
            {groups.map((group) => (
              <li key={group.id}>
                {group.label}: {series.map((s, i) => `${s.name} ${group.valueTexts[i] ?? ''}`).join(', ')}
              </li>
            ))}
          </ul>
        </>
      )}
    </figure>
  );
}
