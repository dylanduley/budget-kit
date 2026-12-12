import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';

import { Icon } from '../Icon/Icon';
import styles from './AppFrame.module.css';

export interface AppFrameProps {
  brand: string;
  /** Beside the brand on phones, under it on wide screens. */
  action?: ReactNode;
  sidebar: ReactNode;
  children: ReactNode;
  mainProps?: Omit<ComponentPropsWithRef<'main'>, 'children' | 'className'>;
}

/** The banner is a dark sidebar from 48rem and a top bar below that. Components inside it use the inverse colours. */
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
