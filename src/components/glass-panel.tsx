import clsx from "clsx";

export function GlassPanel({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={clsx("rounded-3xl border border-white/15 bg-black/35 p-6 shadow-xl backdrop-blur-md", className)}>
      {children}
    </div>
  );
}
