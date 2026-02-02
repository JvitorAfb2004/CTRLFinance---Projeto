import { tv } from "tailwind-variants";

export const title = tv({
  base: "tracking-tight inline font-black text-foreground",
  variants: {
    tone: {
      solid: "text-foreground",
      muted: "text-default-500",
    },
    size: {
      sm: "text-3xl lg:text-4xl",
      md: "text-[2.3rem] lg:text-5xl",
      lg: "text-4xl lg:text-6xl",
    },
    fullWidth: {
      true: "w-full block",
    },
  },
  defaultVariants: {
    size: "md",
    tone: "solid",
  },
});

export const subtitle = tv({
  base: "w-full md:w-1/2 my-2 text-base lg:text-lg text-default-600 block max-w-full",
  variants: {
    fullWidth: {
      true: "!w-full",
    },
  },
  defaultVariants: {
    fullWidth: true,
  },
});
