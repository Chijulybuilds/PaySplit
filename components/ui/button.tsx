import { cn } from "@/lib/utils";

type Variant = "primary" | "outline" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-brand-strong text-white hover:bg-brand-700",
  // light surfaces
  outline: "border border-hair bg-white text-fg hover:bg-gray-50",
  // dark surfaces (landing, auth)
  secondary: "border border-white/20 bg-white/5 text-paper hover:bg-white/10",
  ghost: "text-subtle hover:bg-gray-50 hover:text-fg",
  danger: "border border-red-text/30 bg-white text-red-text hover:bg-red/5",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-4 text-sm",
  lg: "h-14 px-6 text-base",
};

/** Class string so <Link> and <a> can look like buttons too. */
export function buttonStyles(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={buttonStyles(variant, size, className)} {...props} />;
}
