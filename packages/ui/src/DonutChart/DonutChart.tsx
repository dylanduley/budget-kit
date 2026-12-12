import type { ComponentPropsWithRef, ReactElement } from 'react';

import { SwatchDot, swatchColor } from '../SwatchDot/SwatchDot';
import styles from './DonutChart.module.css';

export interface DonutSegment {
  id: string;
  label: string;
  value: number;
  /** The formatted value, such as "$82.47". */
  valueText: string;
  /** null uses the neutral colour. Defaults to the segment's position. */
  colorIndex?: number | null;
}

export interface DonutChartProps extends Omit<ComponentPropsWithRef<'figure'>, 'children'> {
  label: string;
  segments: DonutSegment[];
  centerValue?: string;
  centerLabel?: string;
  /** Shown instead of the legend when every value is 0. */
  emptyText?: string;
}

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function percentText(value: number, total: number): string {
  if (total <= 0) return '0%';
  const percent = (value * 100) / total;
  return percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`;
}

/** The ring is hidden from screen readers; the legend has every value. */
export function DonutChart({
  label,
  segments,
  centerValue,
  centerLabel,
  emptyText = 'Nothing to show yet.',
  className,
  ...rest
}: DonutChartProps): ReactElement {
  const shown = segments
    .map((segment, index) => ({ segment, colorIndex: segment.colorIndex === undefined ? index : segment.colorIndex }))
    .filter(({ segment }) => Number.isFinite(segment.value) && segment.value > 0);
  const total = shown.reduce((sum, { segment }) => sum + segment.value, 0);
  const gap = shown.length > 1 ? 1.5 : 0;
  const arcs = shown.reduce<{ segment: DonutSegment; colorIndex: number | null; length: number; start: number }[]>(
    (list, item) => {
      const previous = list[list.length - 1];
      const start = previous === undefined ? 0 : previous.start + previous.length;
      list.push({ ...item, length: (item.segment.value / total) * CIRCUMFERENCE, start });
      return list;
    },
    [],
  );

  return (
    <figure {...rest} className={className ? `${styles.root} ${className}` : styles.root}>
      <div className={styles.chart}>
        <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" className={styles.svg}>
          <circle cx="50" cy="50" r={RADIUS} className={styles.track} />
          {arcs.map(({ segment, colorIndex, length, start }) => {
            const dash = Math.max(length - gap, 0.5);
            return (
              <circle
                key={segment.id}
                cx="50"
                cy="50"
                r={RADIUS}
                className={styles.segment}
                stroke={swatchColor(colorIndex)}
                strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                strokeDashoffset={-start}
              />
            );
          })}
        </svg>
        {centerValue ? (
          <div className={styles.center} aria-hidden="true">
            <span className={styles.centerValue}>{centerValue}</span>
            {centerLabel ? <span className={styles.centerLabel}>{centerLabel}</span> : null}
          </div>
        ) : null}
      </div>
      <figcaption className={styles.caption}>
        <span className={styles.srOnly}>
          {label}
          {centerValue ? `. ${centerLabel ? `${centerLabel}: ` : ''}${centerValue}` : ''}
        </span>
        {shown.length === 0 ? (
          <span className={styles.empty}>{emptyText}</span>
        ) : (
          // eslint-disable-next-line jsx-a11y/no-redundant-roles
          <ul role="list" className={styles.legend}>
            {shown.map(({ segment, colorIndex }) => (
              <li key={segment.id} className={styles.legendItem}>
                <SwatchDot colorIndex={colorIndex} />
                <span className={styles.legendLabel}>{segment.label}</span>
                <span className={styles.legendValue}>
                  {segment.valueText}
                  <span className={styles.legendPercent}> · {percentText(segment.value, total)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </figcaption>
    </figure>
  );
}
