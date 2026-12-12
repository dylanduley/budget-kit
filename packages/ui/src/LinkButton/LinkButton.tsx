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
  /** For client-side routing, such as next/link. Defaults to <a>. */
  linkComponent?: ComponentType<LinkButtonLinkProps>;
  className?: string;
  children: ReactNode;
}

function DefaultLink({ children, ...props }: LinkButtonLinkProps) {
  return <a {...props}>{children}</a>;
}

/** Looks like a Button. Use it for actions that go to another page. */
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
