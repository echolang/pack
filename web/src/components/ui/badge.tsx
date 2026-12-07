import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1 rounded-xs px-1 py-[3px] font-mono text-[11.5px] leading-none font-medium whitespace-nowrap [&_svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-muted text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]",
        version: "bg-muted text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]",
        signal: "bg-signal-soft text-signal-ink",
        new: "bg-brand text-white",
        warning: "bg-warning-soft text-warning-ink",
        negative: "bg-negative-soft text-negative-ink",
        positive: "bg-positive-soft text-positive-ink",
        outline: "text-muted-foreground shadow-[inset_0_0_0_1px_var(--input)]",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge }
