import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "flex min-h-20 w-full resize-y rounded-md border border-[#2a3140] bg-[#0c0f14] px-2 py-1.5 text-sm text-[#e8eaef] outline-none transition placeholder:text-[#5c6575] focus:border-[#ff3b3b]/70 focus:ring-2 focus:ring-[#ff3b3b]/20 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
