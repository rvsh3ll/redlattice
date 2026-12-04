import { cn } from "@/lib/utils";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "flex h-8 w-full rounded-md border border-[#2a3140] bg-[#0c0f14] px-2 text-sm text-[#e8eaef] outline-none transition placeholder:text-[#5c6575] focus:border-[#ff3b3b]/70 focus:ring-2 focus:ring-[#ff3b3b]/20 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
