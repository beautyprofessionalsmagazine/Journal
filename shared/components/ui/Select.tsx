"use client";

import { Check, ChevronDown, ChevronRight } from "lucide-react";
import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { HelpPopover } from "./HelpPopover";
import { movingTowardSubmenu, type PointerPoint } from "@/shared/lib/pointer-intent";
import { Button } from "@/shared/components/ui/Button";
import { cn } from "@/shared/lib/cn";

export type SelectOption = {
  value: string;
  label: string;
  description?: string;
  display?: ReactNode;
  disabled?: boolean;
  icon?: ReactNode;
  children?: SelectOption[];
};

type SelectPosition = {
  bottom?: number;
  left: number;
  maxHeight: number;
  top?: number;
  width: number;
};

export type SelectProps = {
  feedback?: "idle" | "success" | "error";
  feedbackLabel?: string;
  isLoading?: boolean;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  ariaDescribedBy?: string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
  error?: string;
  hint?: string;
  icon?: ReactNode;
  id?: string;
  invalid?: boolean;
  label?: string;
  name?: string;
  onBlur?: () => void;
  onHighlight?: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  triggerClassName?: string;
};

const VIEWPORT_MARGIN = 12;
const PANEL_GAP = 6;
const MAX_PANEL_HEIGHT = 320;

export function Select({
  feedback, feedbackLabel, isLoading,
  options,
  value,
  onChange,
  ariaDescribedBy,
  ariaLabel,
  className,
  disabled = false,
  error,
  hint,
  icon,
  id,
  invalid = false,
  label,
  name,
  onBlur,
  onHighlight,
  placeholder = "Select an option",
  required = false,
  triggerClassName,
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? `select-${generatedId.replaceAll(":", "")}`;
  const labelId = `${selectId}-label`;
  const listboxId = `${selectId}-listbox`;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef(new Map<string, HTMLButtonElement>());
  const typeaheadRef = useRef("");
  const typeaheadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedValue, setHighlightedValue] = useState<string | null>(null);
  const [position, setPosition] = useState<SelectPosition | null>(null);

  const pointer = useRef<PointerPoint | null>(null);
  const aimTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const aimCandidate = useRef<string | null>(null);
  const invalidMoves = useRef(0);
  function clearAim() { clearTimeout(aimTimer.current); aimCandidate.current = null; invalidMoves.current = 0; }
  function hoverOption(option: SelectOption, point: PointerPoint) {
    const childPanel = panelRef.current?.querySelectorAll<HTMLElement>(".bpm-select-group")[1];
    const isParent = options.some((parent) => parent.value === option.value);
    if (isParent && expandedValue && option.value !== expandedValue && childPanel && pointer.current && movingTowardSubmenu(pointer.current, point, childPanel.getBoundingClientRect())) {
      clearTimeout(aimTimer.current);
      aimCandidate.current = option.value;
      aimTimer.current = setTimeout(() => highlight(option.value), 400);
    } else highlight(option.value);
  }
  const [expandedValue, setExpandedValue] = useState<string | null>(null);
  const allOptions = useMemo(
    () => options.flatMap((option) => [option, ...(option.children ?? [])]),
    [options],
  );
  const expandedOption = options.find(
    (option) => option.value === expandedValue,
  );
  // Reserve the category and subcategory columns before hover so targets do not move.
  const hasChildren = options.some((option) => Boolean(option.children?.length));
  const visibleOptions = options.flatMap((option) => [
    option,
    ...(option.value === expandedValue ? (option.children ?? []) : []),
  ]);
  function highlight(value: string | null) {
    clearAim();
    setHighlightedValue(value);
    const parent = options.find(
      (option) =>
        option.value === value ||
        option.children?.some((child) => child.value === value),
    );
    setExpandedValue(parent?.children?.length ? parent.value : null);
    if (value !== null) onHighlight?.(value);
  }
  const enabledOptions = useMemo(
    () => allOptions.filter((option) => !option.disabled),
    [allOptions],
  );
  const selectedOption =
    allOptions.find((option) => option.value === value) ?? null;
  const describedBy = [
    ariaDescribedBy,
    error ? errorId : null,
    hint ? hintId : null,
  ]
    .filter(Boolean)
    .join(" ");

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;

    if (!trigger) {
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const availableWidth = window.innerWidth - VIEWPORT_MARGIN * 2;
    const width = Math.min(
      hasChildren && window.innerWidth >= 640 ? Math.max(520, rect.width * 2) : Math.max(240, rect.width),
      availableWidth,
    );
    const left = Math.min(
      Math.max(rect.left, VIEWPORT_MARGIN),
      window.innerWidth - width - VIEWPORT_MARGIN,
    );
    const spaceBelow =
      window.innerHeight - rect.bottom - VIEWPORT_MARGIN - PANEL_GAP;
    const spaceAbove = rect.top - VIEWPORT_MARGIN - PANEL_GAP;
    const openAbove = spaceBelow < 180 && spaceAbove > spaceBelow;
    const availableHeight = openAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(96, Math.min(MAX_PANEL_HEIGHT, availableHeight));

    setPosition({
      bottom: openAbove ? window.innerHeight - rect.top + PANEL_GAP : undefined,
      left,
      maxHeight,
      top: openAbove ? undefined : rect.bottom + PANEL_GAP,
      width,
    });
  }, [hasChildren]);

  const close = useCallback(
    (restoreFocus = false) => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }

      clearAim();
      pointer.current = null;
      setIsOpen(false);
      closeTimerRef.current = setTimeout(() => {
        setIsMounted(false);
        setPosition(null);
        closeTimerRef.current = null;
      }, 150);
      onBlur?.();

      if (restoreFocus) {
        window.requestAnimationFrame(() => triggerRef.current?.focus());
      }
    },
    [onBlur],
  );

  const open = useCallback(
    (direction: "first" | "last" | "selected" = "selected") => {
      if (disabled || enabledOptions.length === 0) {
        return;
      }

      const initialOption =
        direction === "first"
          ? enabledOptions[0]
          : direction === "last"
            ? enabledOptions[enabledOptions.length - 1]
            : (enabledOptions.find((option) => option.value === value) ??
              enabledOptions[0]);

      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      setHighlightedValue(initialOption?.value ?? null);
      const parent = options.find(
        (option) =>
          option.value === initialOption?.value ||
          option.children?.some(
            (child) => child.value === initialOption?.value,
          ),
      );
      setExpandedValue(parent?.children?.length ? parent.value : null);
      updatePosition();
      setPortalHost(triggerRef.current?.closest("dialog") ?? document.body);
      setIsMounted(true);
      window.requestAnimationFrame(() => setIsOpen(true));
    },
    [disabled, enabledOptions, options, updatePosition, value],
  );

  useEffect(() => {
    if (!isMounted) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !triggerRef.current?.contains(event.target) &&
        !panelRef.current?.contains(event.target)
      ) {
        close();
      }
    }

    function handleViewportChange() {
      updatePosition();
    }

    const frame = window.requestAnimationFrame(updatePosition);
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [close, isMounted, updatePosition]);

  useEffect(() => {
    if (!isOpen || !highlightedValue) {
      return;
    }

    optionRefs.current
      .get(highlightedValue)
      ?.scrollIntoView({ block: "nearest" });
  }, [highlightedValue, isOpen]);

  useEffect(
    () => () => {
      clearTimeout(aimTimer.current);
      if (typeaheadTimerRef.current) {
        clearTimeout(typeaheadTimerRef.current);
      }
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  function moveHighlight(direction: 1 | -1) {
    if (enabledOptions.length === 0) {
      return;
    }

    const navigable = visibleOptions.filter((option) => !option.disabled);
    const currentIndex = navigable.findIndex(
      (option) => option.value === highlightedValue,
    );
    const nextIndex =
      currentIndex === -1
        ? direction === 1
          ? 0
          : navigable.length - 1
        : (currentIndex + direction + navigable.length) % navigable.length;

    highlight(navigable[nextIndex]?.value ?? null);
  }

  function selectOption(option: SelectOption) {
    if (option.disabled) {
      return;
    }

    onChange(option.value);
    close(true);
  }

  function handleTypeahead(key: string) {
    if (!/^[\p{L}\p{N} ]$/u.test(key)) {
      return null;
    }

    typeaheadRef.current += key.toLocaleLowerCase();

    if (typeaheadTimerRef.current) {
      clearTimeout(typeaheadTimerRef.current);
    }

    typeaheadTimerRef.current = setTimeout(() => {
      typeaheadRef.current = "";
    }, 600);

    const match = enabledOptions.find((option) =>
      option.label.toLocaleLowerCase().startsWith(typeaheadRef.current),
    );

    return match?.value ?? null;
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      isOpen &&
      event.key === "ArrowRight" &&
      expandedOption?.children?.length
    ) {
      event.preventDefault();
      highlight(
        expandedOption.children.find((option) => !option.disabled)?.value ??
          null,
      );
      return;
    }
    if (isOpen && event.key === "ArrowLeft" && expandedOption) {
      event.preventDefault();
      highlight(expandedOption.value);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (isOpen) {
        moveHighlight(1);
      } else {
        open("selected");
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (isOpen) {
        moveHighlight(-1);
      } else {
        open("last");
      }
      return;
    }

    if (event.key === "Home" && isOpen) {
      event.preventDefault();
      highlight(enabledOptions[0]?.value ?? null);
      return;
    }

    if (event.key === "End" && isOpen) {
      event.preventDefault();
      highlight(enabledOptions[enabledOptions.length - 1]?.value ?? null);
      return;
    }

    if ((event.key === "Enter" || event.key === " ") && isOpen) {
      event.preventDefault();
      const option = allOptions.find((item) => item.value === highlightedValue);

      if (option) {
        selectOption(option);
      }
      return;
    }

    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      close(true);
      return;
    }

    if (event.key === "Tab" && isOpen) {
      close();
      return;
    }

    if (!isOpen && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      open();
      return;
    }

    const typeaheadMatch = handleTypeahead(event.key);

    if (typeaheadMatch) {
      if (!isOpen) {
        open();
      }
      highlight(typeaheadMatch);
    }
  }

  function handleBlur() {
    window.setTimeout(() => {
      const activeElement = document.activeElement;

      if (
        activeElement &&
        !triggerRef.current?.contains(activeElement) &&
        !panelRef.current?.contains(activeElement)
      ) {
        if (isOpen) {
          close();
        } else {
          onBlur?.();
        }
      }
    }, 0);
  }

  const panelStyle: CSSProperties | undefined = position
    ? {
        bottom: position.bottom,
        left: position.left,
        maxHeight: position.maxHeight,
        top: position.top,
        width: position.width,
      }
    : undefined;

  function renderOption(option: SelectOption) {
    const isSelected = option.value === value;
    const isHighlighted = option.value === highlightedValue;

    return (
      <button
        aria-selected={isSelected}
        className={cn(
          "bpm-select-option flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors",
          isSelected && "bg-black text-white",
          isHighlighted && !isSelected && "bg-black/[0.06]",
          option.disabled && "cursor-not-allowed text-[var(--text-muted)]",
        )}
        disabled={option.disabled}
        id={`${listboxId}-${toDomId(option.value)}`}
        key={option.value}
        onClick={() => {
          if (option.children?.length && expandedValue !== option.value)
            highlight(
              option.children.find((child) => !child.disabled)?.value ??
                option.value,
            );
          else selectOption(option);
        }}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse" && !option.disabled)
            hoverOption(option, { x: event.clientX, y: event.clientY });
        }}
        ref={(element) => {
          if (element) {
            optionRefs.current.set(option.value, element);
          } else {
            optionRefs.current.delete(option.value);
          }
        }}
        role="option"
        tabIndex={-1}
        type="button"
      >
        {option.icon ? <span className="shrink-0">{option.icon}</span> : null}
        <span className="min-w-0 flex-1">
          <span className="block break-words">
            {option.display ?? option.label}
          </span>
          {option.description ? (
            <span
              className={cn(
                "mt-0.5 block text-xs leading-5 text-[var(--text-muted)]",
                isSelected && "text-white/70",
              )}
            >
              {option.description}
            </span>
          ) : null}
        </span>
        {option.children?.length ? (
          <ChevronRight size={15} aria-hidden="true" />
        ) : null}
        <Check
          aria-hidden="true"
          className={cn("shrink-0", isSelected ? "opacity-100" : "opacity-0")}
          size={15}
          strokeWidth={2}
        />
      </button>
    );
  }

  return (
    <div className={cn("min-w-0", className)}>
      {label ? (
        <div className="bpm-field-heading"><label
          className="bpm-field-label mb-2 block"
          htmlFor={selectId}
          id={labelId}
        >
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>{hint && <HelpPopover title={label} contentId={hintId}><p>{hint}</p></HelpPopover>}</div>
      ) : null}
      {name ? <input name={name} type="hidden" value={value} /> : null}
      <div className="bpm-select-control"><Button
        aria-activedescendant={
          isOpen && highlightedValue
            ? `${listboxId}-${toDomId(highlightedValue)}`
            : undefined
        }
        data-popup-side={
          isOpen
            ? position?.bottom !== undefined
              ? "above"
              : "below"
            : undefined
        }
        aria-controls={listboxId}
        aria-describedby={describedBy || undefined}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-invalid={Boolean(error) || invalid || undefined}
        aria-label={label ? undefined : ariaLabel}
        aria-labelledby={label ? labelId : undefined}
        aria-required={required || undefined}
        className={cn(
          "bpm-select-trigger",
          !selectedOption && "text-[var(--text-muted)]",
          (error || invalid) && "border-red-700 hover:border-red-700",
          triggerClassName,
        )}
        disabled={disabled}
        isLoading={isLoading}
        loadingLabel="Сохранение"
        feedback={feedback}
        feedbackLabel={feedbackLabel}
        id={selectId}
        onBlur={handleBlur}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={handleKeyDown}
        ref={triggerRef}
        role="combobox"
        variant="secondary"
      >
        <span className="flex min-w-0 items-center gap-2">
          {selectedOption?.icon ?? icon}
          <span className="truncate">
            {selectedOption?.display ?? selectedOption?.label ?? placeholder}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "shrink-0 transition-transform duration-150",
            isOpen && "rotate-180",
          )}
          size={16}
          strokeWidth={1.6}
        />
      </Button>{!label && hint && <HelpPopover title={ariaLabel || "Details"} contentId={hintId}><p>{hint}</p></HelpPopover>}</div>

      {error ? (
        <p
          className="mt-2 text-xs leading-5 text-red-700"
          id={errorId}
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {isMounted && position
        ? createPortal(
            <div
              aria-hidden={!isOpen}
              className={cn(
                "bpm-select-popup fixed z-[1000] overscroll-contain border p-1 transition-opacity duration-150",
                hasChildren && "bpm-select-cascade",
                isOpen ? "opacity-100" : "pointer-events-none opacity-0",
              )}
              data-side={position.bottom !== undefined ? "above" : "below"}
              id={listboxId}
              ref={panelRef}
              onPointerLeave={() => { clearAim(); pointer.current = null; }}
              onPointerMove={(event) => {
                if (event.pointerType !== "mouse") return;
                const point = { x: event.clientX, y: event.clientY };
                const childPanel = panelRef.current?.querySelectorAll<HTMLElement>(".bpm-select-group")[1];
                if (aimCandidate.current && childPanel) {
                  if (childPanel.contains(event.target as Node)) clearAim();
                  else if (pointer.current && !movingTowardSubmenu(pointer.current, point, childPanel.getBoundingClientRect())) {
                    invalidMoves.current += 1;
                    if (invalidMoves.current >= 2) highlight(aimCandidate.current);
                  } else invalidMoves.current = 0;
                }
                pointer.current = point;
              }}
              role="listbox"
              style={panelStyle}
            >
              {options.length > 0 ? (
                [
                  options,
                  ...(expandedOption?.children?.length
                    ? [expandedOption.children]
                    : []),
                ].map((group, groupIndex) => (
                  <div
                    role="group"
                    aria-label={groupIndex ? expandedOption?.label : undefined}
                    className="bpm-select-group"
                    style={{ maxHeight: position.maxHeight - 10 }}
                    key={groupIndex}
                  >
                    {group.map(renderOption)}
                  </div>
                ))
              ) : (
                <p className="px-3 py-4 text-sm text-[var(--text-muted)]">
                  No options available
                </p>
              )}
            </div>,
            portalHost ?? document.body,
          )
        : null}
    </div>
  );
}

function toDomId(value: string) {
  return Array.from(value, (character) =>
    character.codePointAt(0)!.toString(16),
  ).join("-");
}
