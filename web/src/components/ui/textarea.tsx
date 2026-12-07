import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-20 w-full rounded-sm border border-input bg-field px-2 py-1.5 text-[13px] transition-[border-color] duration-75 outline-none placeholder:text-faint hover:border-faint focus-visible:border-brand focus-visible:shadow-[var(--focus)] focus-visible:outline-none disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
