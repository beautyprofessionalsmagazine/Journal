import { LoaderCircle, Check, AlertCircle } from "lucide-react";
import Link from "next/link";
import {
  forwardRef,
  type ButtonHTMLAttributes,
  type ComponentProps,
} from "react";
import { cn } from "@/shared/lib/cn";

/** Primary uses Inter; only the editorial-home context opts into the selected serif.
 * Selected actions. Legacy aliases preserve existing behavior without another visual family. */
export type ButtonVariant =
  | "warm"
  | "lavender"
  | "ghost"
  | "primary"
  | "primaryInverse"
  | "secondary"
  | "secondaryInverse"
  | "tertiary"
  | "text"
  | "pill"
  | "outline"
  | "icon"
  | "destructive";
export type ButtonSize = "sm" | "default" | "lg" | "icon";
const variants: Record<ButtonVariant, string> = {
  warm: "bpm-action bpm-secondary-warm",
  lavender: "bpm-action bpm-secondary-lavender",
  ghost: "bpm-action bpm-ghost",
  primary: "bpm-action bpm-primary-editorial",
  primaryInverse: "bpm-action bpm-primary-inverse bpm-on-dark",
  secondary: "bpm-action bpm-secondary-chrome",
  secondaryInverse: "bpm-action bpm-secondary-inverse bpm-on-dark",
  tertiary: "bpm-action bpm-tertiary-paper",
  text: "bpm-link bpm-underline-fine bpm-text-control",
  pill: "bpm-action bpm-pill-nude",
  outline: "bpm-action bpm-secondary-chrome",
  icon: "bpm-action bpm-tertiary-paper",
  destructive: "bpm-action bpm-tertiary-paper",
};
export function buttonStyles({
  className,
  size,
  variant = "primary",
}: { className?: string; size?: ButtonSize; variant?: ButtonVariant } = {}) {
  const resolvedSize = size ?? (variant === "icon" ? "icon" : "default");
  return cn(variants[variant], `bpm-size-${resolvedSize}`, className);
}
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  feedback?: "idle" | "success" | "error";
  feedbackLabel?: string;
  isLoading?: boolean;
  loadingLabel?: string;
  size?: ButtonSize;
  variant?: ButtonVariant;
};
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      children,
      className,
      disabled,
      isLoading = false,
      loadingLabel = "Loading",
      feedback = "idle",
      feedbackLabel,
      size,
      type = "button",
      variant = "primary",
      "aria-label": ariaLabel,
      ...props
    },
    ref,
  ) {
    return (
      <button
        {...props}
        aria-label={
          isLoading ? ariaLabel || loadingLabel || "Loading" : ariaLabel
        }
        aria-busy={isLoading || undefined}
        data-feedback={feedback}
        data-intent={variant === "destructive" ? "destructive" : undefined}
        className={buttonStyles({ className, size, variant })}
        disabled={disabled || isLoading}
        ref={ref}
        type={type}
      >
        <span
          className="bpm-button-label"
          style={isLoading ? { visibility: "hidden" } : undefined}
          aria-hidden={isLoading || undefined}
        >
          {!isLoading && feedback === "success" && <Check size={16} aria-hidden="true" />}
          {!isLoading && feedback === "error" && <AlertCircle size={16} aria-hidden="true" />}
          {children}
        </span>
        {!isLoading && feedback !== "idle" && <span className="sr-only" role={feedback === "error" ? "alert" : "status"}>{feedbackLabel || (feedback === "success" ? "Saved" : "Could not save")}</span>}
        {isLoading && (
          <span className="bpm-button-progress">
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin"
              strokeWidth={1.8}
            />
            {loadingLabel && <span>{loadingLabel}</span>}
          </span>
        )}
      </button>
    );
  },
);
export type ButtonLinkProps = ComponentProps<typeof Link> & {
  size?: ButtonSize;
  variant?: ButtonVariant;
};
export function ButtonLink({
  children,
  className,
  size,
  variant = "primary",
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buttonStyles({ className, size, variant })} {...props}>
      {children}
    </Link>
  );
}
/** Inline reading links keep native link semantics and the selected persistent underline. */
export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link className={cn("bpm-link bpm-underline-fine", className)} {...props} />
  );
}
