import { cn } from "@/lib/utils";

/** The logo: the Devanagari letter "सा" from साथी (companion) on saffron. */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-[28%] bg-primary font-bold text-primary-foreground", className)}
      style={{ width: size, height: size, fontSize: size * 0.58, lineHeight: 1 }}
    >
      सा
    </span>
  );
}
