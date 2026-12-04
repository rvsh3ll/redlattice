import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3b3b]/70 disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        default: "bg-[#ff3b3b] text-white hover:bg-[#d62828]",
        outline: "border border-[#2a3140] bg-transparent text-[#e8eaef] hover:bg-white/5",
        ghost: "text-[#c5cad6] hover:bg-white/10 hover:text-white",
        subtle: "bg-white/5 text-[#e8eaef] hover:bg-white/10",
      },
      size: {
        default: "h-9 px-3",
        sm: "h-8 px-2.5 text-xs",
        icon: "h-8 w-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

function Button({ className, variant, size, asChild = false, type = "button", ...props }: ButtonProps) {
  const classNames = cn(buttonVariants({ variant, size }), className);
  if (asChild) {
    return <Slot className={classNames} {...props} />;
  }
  return <button className={classNames} type={type} {...props} />;
}

export { Button, buttonVariants };
