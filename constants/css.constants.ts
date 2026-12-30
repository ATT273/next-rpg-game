import { cn } from "@/lib/utils";

export const DEFAULT_BUTTON_CLASSES = "cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded-md";

export type ButtonVariant = "primary" | "secondary" | "success" | "danger" | "outline" | "crimson" | "iron";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

// Colors/gradients live in public/styles.css (.btn-*), so the whole look can be swapped (e.g. for image buttons) in one place
const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "btn btn-primary",
  secondary: "btn btn-secondary",
  success: "btn btn-success",
  danger: "btn btn-danger",
  outline: "btn btn-outline",
  crimson: "btn btn-crimson",
  iron: "btn btn-iron",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "px-3 py-1 text-sm",
  md: "px-5 py-2 text-lg",
  lg: "px-6 py-3 text-xl",
  icon: "size-9 p-0 text-2xl leading-none",
};

// One place for button look & feel: pick a variant + size instead of hand-writing colors per screen
export const buttonClass = (variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) =>
  cn(
    DEFAULT_BUTTON_CLASSES,
    "inline-flex items-center justify-center gap-2",
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    className,
  );
