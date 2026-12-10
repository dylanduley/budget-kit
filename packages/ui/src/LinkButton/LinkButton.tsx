import type { ComponentType, ReactElement, ReactNode } from 'react';

import type { ButtonSize, ButtonVariant } from '../Button/Button';
import styles from '../Button/Button.module.css';

// What the link component receives. A plain <a> satisfies it; so does next/link's Link.
export interface LinkButtonLinkProps {
  href: string;
  className: string;
  'data-variant': ButtonVariant;
  'data-size': ButtonSize;
  children: ReactNode;
}

export interface LinkButtonProps {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Rendered instead of <a>, for client-side routing (for example next/link). */
  linkComponent?: ComponentType<LinkButtonLinkProps>;
  className?: string;
  children: ReactNode;
}

function DefaultLink({ children, ...props }: LinkButtonLinkProps) {
  return <a {...props}>{children}</a>;
}

/** A link that looks like a Button. Use it when the action goes to another page, so it opens in a new tab and reads as a link. */
export function LinkButton({
  href,
  variant = 'primary',
  size = 'md',
  linkComponent: Link = DefaultLink,
  className,
  children,
}: LinkButtonProps): ReactElement {
  const base = styles.button ?? '';
  return (
    <Link href={href} className={className ? `${base} ${className}` : base} data-variant={variant} data-size={size}>
      <span className={styles.label}>{children}</span>
    </Link>
  );
}
