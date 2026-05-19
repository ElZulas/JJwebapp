import clsx from "clsx";
import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "ghost";

const styles: Record<Variant, string> = {
  primary:
    "inline-flex items-center justify-center rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:bg-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
  secondary:
    "inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40",
  ghost:
    "inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-neutral-900/80 transition hover:bg-neutral-950/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950/25",
};

type ButtonBase = {
  className?: string;
  variant?: Variant;
  children?: React.ReactNode;
};

type ButtonAsLink = ButtonBase & {
  href: string;
} & Omit<ComponentProps<typeof Link>, "href" | "className" | "children">;

type ButtonAsButton = ButtonBase &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

export type ButtonProps = ButtonAsLink | ButtonAsButton;

export function Button({ href, className, variant = "primary", children, ...props }: ButtonProps) {
  const cls = clsx(styles[variant], className);

  if (href) {
    const linkProps = props as Omit<ComponentProps<typeof Link>, "href" | "className" | "children">;
    return (
      <Link className={cls} href={href} {...linkProps}>
        {children}
      </Link>
    );
  }

  const buttonProps = props as React.ButtonHTMLAttributes<HTMLButtonElement>;
  const { type, ...rest } = buttonProps;

  return (
    <button className={cls} type={type ?? "button"} {...rest}>
      {children}
    </button>
  );
}
