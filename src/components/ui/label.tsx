import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/utils";

function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      className={cn("text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7e8796]", className)}
      {...props}
    />
  );
}

export { Label };
