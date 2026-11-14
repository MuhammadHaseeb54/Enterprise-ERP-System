import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-xl border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:ring-2 focus-visible:ring-[#E9FFA6] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-[#E9FFA6] text-[#0D0E12] font-semibold hover:bg-[#ddf58e] shadow-sm",
        lime: "bg-[#E9FFA6] text-[#0D0E12] font-semibold hover:bg-[#ddf58e] shadow-sm rounded-full",
        violet: "bg-[#5245CC] text-white font-medium hover:bg-[#4338CA] shadow-md shadow-[#5245CC]/25",
        outline:
          "border-white/10 bg-[#16171F] text-white hover:bg-white/5 hover:border-white/20",
        secondary:
          "bg-[#1A1C24] text-white hover:bg-[#222530] border border-white/5",
        ghost:
          "hover:bg-white/5 hover:text-white text-neutral-400",
        destructive:
          "bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/20",
        link: "text-[#E9FFA6] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 gap-2 px-4 py-2",
        xs: "h-7 gap-1 rounded-lg px-2 text-xs",
        sm: "h-8 gap-1.5 rounded-lg px-3 text-xs",
        lg: "h-11 gap-2.5 rounded-2xl px-6 text-base font-semibold",
        pill: "h-9 gap-2 px-5 py-2 rounded-full",
        icon: "size-9 rounded-full",
        "icon-sm": "size-8 rounded-full",
        "icon-lg": "size-11 rounded-full",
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
