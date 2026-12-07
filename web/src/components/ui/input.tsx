import * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-[26px] w-full min-w-0 rounded-sm border border-input bg-field px-2 text-[13px] transition-[border-color] duration-75 outline-none placeholder:text-faint hover:border-faint focus-visible:border-brand focus-visible:shadow-[var(--focus)] focus-visible:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }
