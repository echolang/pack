import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-sm border-0 text-[13px] leading-none font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-75 ease-[var(--ease)] outline-none select-none focus-visible:shadow-[var(--focus)] active:brightness-92 disabled:pointer-events-none disabled:opacity-50 aria-invalid:text-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        default:
          "ticks bg-primary text-primary-foreground [--tick:var(--foreground)] shadow-[inset_0_1px_0_rgb(255_255_255/0.15),0_1px_1px_rgb(0_0_0/0.12)] hover:bg-primary-hover",
        outline:
          "ticks bg-card text-foreground shadow-[0_0_0_1px_var(--input),0_1px_1px_rgb(0_0_0/0.04)] hover:bg-muted aria-expanded:bg-muted focus-visible:shadow-[0_0_0_1px_var(--input),var(--focus)]",
        secondary:
          "ticks bg-secondary text-secondary-foreground hover:bg-accent",
        ghost:
          "text-muted-foreground hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground",
        destructive:
          "ticks [--tick:var(--negative)] bg-negative-soft text-negative-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--negative)_30%,transparent)] hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--negative)_60%,transparent)]",
        link: "h-auto! px-0! text-link underline-offset-4 hover:underline",
      },
      size: {
        default: "h-[26px] px-2.5",
        xs: "h-5 gap-1 px-1.5 text-[11.5px] [--tick-len:3px] [&_svg:not([class*='size-'])]:size-3",
        sm: "h-6 px-2 text-[12px] [--tick-len:4px]",
        lg: "h-8 px-3.5 text-[13.5px]",
        icon: "size-[26px]",
        "icon-xs": "size-5 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-6",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
