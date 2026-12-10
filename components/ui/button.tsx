import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "acid" | "dark" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "acid", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      acid: "bg-[#53c619] text-[#18181a] font-bold hover:bg-[#62d627] active:scale-[0.98] border-2 border-[#18181a] shadow-[4px_4px_0_#18181a]",
      dark: "bg-[#18181a] text-[#efece6] font-semibold hover:bg-[#27272b] border-2 border-[#18181a] active:scale-[0.98]",
      outline:
        "bg-[#f7f5f0] text-[#18181a] font-bold border-2 border-[#18181a] hover:bg-[#53c619] hover:text-[#18181a] active:scale-[0.98]",
      ghost:
        "bg-transparent text-white/85 hover:text-white hover:bg-white/10 active:scale-[0.98]",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-9 px-3.5 text-xs rounded-full",
      md: "h-11 px-5 text-sm rounded-full",
      lg: "h-13 px-7 text-base rounded-full",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all cursor-pointer disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#18181a]",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
