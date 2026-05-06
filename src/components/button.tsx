import clsx from "clsx";
import Link from "next/link";

type Variant = "primary" | "secondary" | "ghost";

const styles: Record<Variant, string> = {
  primary:
    "inline-flex items-center justify-center rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:bg-brand-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
  secondary:
    "inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40",
  ghost:
    "inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-neutral-900/80 transition hover:bg-neutral-950/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950/25",
};

export function Button({
  href,
  className,
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: string;
  variant?: Variant;
}) {
  const cls = clsx(styles[variant], className);

  if ("type" in props && props.type) {
    return <button className={cls} {...props} />;
  }

  if (href) {
    return (
      <Link className={cls} href={href}>
        {props.children}
      </Link>
    );
  }

  return <button className={cls} {...props} />;
}
