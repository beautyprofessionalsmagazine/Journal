"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { EditorialIcon } from "./EditorialIcon";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Button } from "@/shared/components/ui";

gsap.registerPlugin(useGSAP);

/** Top-layer focus/inert semantics remain active until the closing motion finishes. */
export function NavigationDialog({
  open,
  onClose,
  title,
  children,
  initialFocus = "navigation",
  returnFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  initialFocus?: "navigation" | "search";
  returnFocusRef?: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const restore = useRef<(() => void) | null>(null);
  useGSAP(
    () => {
      const dialog = ref.current;
      if (!dialog) return;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (open) {
        if (!dialog.open) {
          const previous =
            returnFocusRef?.current ??
            (document.activeElement as HTMLElement | null);
          const overflow = document.body.style.overflow;
          restore.current = () => {
            document.body.style.overflow = overflow;
            if (previous?.isConnected) previous.focus({ preventScroll: true });
          };
          dialog.showModal();
          document.body.style.overflow = "hidden";
          dialog
            .querySelector<HTMLElement>(
              initialFocus === "search" ? "input" : "[data-navigation-close]",
            )
            ?.focus({ preventScroll: true });
          gsap.set(dialog, { clipPath: "inset(0 0 100% 0)" });
        }
        gsap.to(dialog, {
          clipPath: "inset(0 0 0% 0)",
          duration: reduced ? 0 : 0.55,
          ease: "power3.inOut",
          overwrite: true,
        });
        if (!reduced)
          gsap.fromTo(
            dialog.querySelectorAll(
              ".menu-art-link, .menu-utilities, .global-search",
            ),
            { opacity: 0, y: -24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              delay: 0.12,
              stagger: 0.045,
              ease: "power3.out",
              overwrite: true,
              clearProps: "transform,opacity",
            },
          );
      } else if (dialog.open) {
        gsap.to(dialog, {
          clipPath: "inset(0 0 100% 0)",
          duration: reduced ? 0 : 0.35,
          ease: "power3.inOut",
          overwrite: true,
          onComplete: () => {
            dialog.close();
            restore.current?.();
            restore.current = null;
          },
        });
      }
    },
    { scope: ref, dependencies: [open, initialFocus] },
  );
  useEffect(
    () => () => {
      restore.current?.();
      restore.current = null;
    },
    [],
  );
  return (
    <dialog
      ref={ref}
      className="navigation-dialog"
      aria-label={title}
      onKeyDown={(event) => {
        if (
          event.key !== "Tab" ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey
        )
          return;
        // WebKit can hand Tab to body after an animated native dialog opens.
        // Traverse available controls deterministically while retaining showModal.
        const controls = [
          ...event.currentTarget.querySelectorAll<HTMLElement>(
            "a[href], button, input, select, textarea, [tabindex]",
          ),
        ].filter(
          (node) =>
            node.tabIndex >= 0 &&
            !node.matches(":disabled") &&
            !node.closest("[inert]") &&
            node.getClientRects().length > 0 &&
            getComputedStyle(node).visibility !== "hidden",
        );
        event.preventDefault();
        if (!controls.length) return;
        const index = controls.indexOf(document.activeElement as HTMLElement);
        const next =
          index < 0
            ? event.shiftKey
              ? controls.length - 1
              : 0
            : (index + (event.shiftKey ? -1 : 1) + controls.length) %
              controls.length;
        controls[next].focus({ preventScroll: false });
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientY > r.bottom ||
            e.clientY < r.top ||
            e.clientX < r.left ||
            e.clientX > r.right
          )
            onClose();
        }
      }}
    >
      <div className="navigation-dialog-inner">
        <div className="dialog-heading">
          <h2>{title}</h2>
          <Button
            type="button"
            variant="secondaryInverse"
            size="icon"
            aria-label={`Close ${title.toLowerCase()}`}
            data-navigation-close
            onClick={onClose}
          >
            <EditorialIcon name="close" size={24} />
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
