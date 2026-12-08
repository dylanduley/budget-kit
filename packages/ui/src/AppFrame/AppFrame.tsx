import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';

import { Icon } from '../Icon/Icon';
import styles from './AppFrame.module.css';

export interface AppFrameProps {
  /** Product name shown with the logo mark at the top of the banner. */
  brand: string;
  /** The primary action, such as an Add expense button: beside the brand on phones, under it on wide screens. */
  action?: ReactNode;
  /** The rest of the banner: month switcher, navigation. */
  sidebar: ReactNode;
  /** The page itself, rendered inside <main>. */
  children: ReactNode;
  /** Props for the <main> element, such as aria-busy. */
  mainProps?: Omit<ComponentPropsWithRef<'main'>, 'children' | 'className'>;
}

/**
 * The page frame: the banner as a dark sidebar beside the main content from the md breakpoint,
 * and as a top bar below it. Components inside the banner use the inverse (dark) colours.
 */
export function AppFrame({ brand, action, sidebar, children, mainProps }: AppFrameProps): ReactElement {
  return (
    <div className={styles.frame}>
      <header className={styles.sidebar} data-part="sidebar">
        <div className={styles.sidebarInner}>
          <div className={styles.top}>
            <p className={styles.brand}>
              <span className={styles.mark}>
                <Icon name="wallet" size={18} />
              </span>
              {brand}
            </p>
            {action ? (
              <div data-part="action" className={styles.action}>
                {action}
              </div>
            ) : null}
          </div>
          {sidebar}
        </div>
      </header>
      <main {...mainProps} className={styles.main}>
        <div className={styles.content}>{children}</div>
      </main>
    </div>
  );
}
