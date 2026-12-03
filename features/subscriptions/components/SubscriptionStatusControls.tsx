"use client";
import { useEffect, useState, useTransition } from "react";
import { Check, LoaderCircle, AlertCircle } from "lucide-react";
import {
  updateSubscriptionDeliveryStatusAction,
  updateSubscriptionStatusAction,
} from "../server/subscription-actions";
import {
  subscriptionDeliveryStatusLabels,
  subscriptionDeliveryStatusValues,
  subscriptionStatusLabels,
  subscriptionStatusValues,
  type SubscriptionDeliveryStatus,
  type SubscriptionStatus,
} from "../types/subscription";
import { PillSelect } from "@/shared/components/ui";
const statusOptions = subscriptionStatusValues.map((value) => ({
  label: subscriptionStatusLabels[value],
  value,
}));
const deliveryOptions = subscriptionDeliveryStatusValues.map((value) => ({
  label: subscriptionDeliveryStatusLabels[value],
  value,
}));
export function SubscriptionStatusControls({
  id,
  status,
  deliveryStatus,
  layout = "row",
  only,
}: {
  id: string;
  status: SubscriptionStatus;
  deliveryStatus: SubscriptionDeliveryStatus;
  layout?: "row" | "stack";
  only?: "status" | "delivery";
}) {
  const [pending, start] = useTransition();
  const [current, setCurrent] = useState(status);
  const [delivery, setDelivery] = useState(deliveryStatus);
  const [feedback, setFeedback] = useState<{
    failed: boolean;
    message: string;
  } | null>(null);
  useEffect(() => {
    if (!feedback || feedback.failed) return;
    const timer = setTimeout(() => setFeedback(null), 2000);
    return () => clearTimeout(timer);
  }, [feedback]);
  function change(kind: "status" | "delivery", value: string) {
    const previous = kind === "status" ? current : delivery;
    if (kind === "status") setCurrent(value as SubscriptionStatus);
    else setDelivery(value as SubscriptionDeliveryStatus);
    setFeedback(null);
    start(async () => {
      try {
        const result =
          kind === "status"
            ? await updateSubscriptionStatusAction(
                id,
                value as SubscriptionStatus,
              )
            : await updateSubscriptionDeliveryStatusAction(
                id,
                value as SubscriptionDeliveryStatus,
              );
        if (!result.ok) throw new Error(result.message);
        setFeedback({ failed: false, message: "Сохранено" });
      } catch (error) {
        if (kind === "status") setCurrent(previous as SubscriptionStatus);
        else setDelivery(previous as SubscriptionDeliveryStatus);
        setFeedback({
          failed: true,
          message:
            error instanceof Error
              ? error.message
              : "Не удалось сохранить. Повторите выбор.",
        });
      }
    });
  }
  return (
    <div
      className={`subscription-status-controls ${!only && layout === "row" ? "status-controls-pair" : ""}`}
      data-pending={pending || undefined}
    >
      {only !== "delivery" && (
        <PillSelect
          disabled={pending}
          label={only ? undefined : "Статус"}
          ariaLabel="Статус"
          tone={
            current === "active"
              ? "success"
              : current === "pending"
                ? "warning"
                : "neutral"
          }
          value={current}
          options={statusOptions}
          onChange={(v) => change("status", v)}
        />
      )}
      {only !== "status" && (
        <PillSelect
          disabled={pending}
          label={only ? undefined : "Доставка"}
          ariaLabel="Доставка"
          tone={
            delivery === "completed"
              ? "success"
              : delivery === "pending"
                ? "warning"
                : "neutral"
          }
          value={delivery}
          options={deliveryOptions}
          onChange={(v) => change("delivery", v)}
        />
      )}
      <span
        className={`interaction-feedback status-control-feedback ${feedback?.failed ? "is-error" : "is-success"}`}
        role={feedback?.failed ? "alert" : "status"}
      >
        {pending ? (
          <>
            <LoaderCircle className="quiet-spinner" size={12} />
            <span className="sr-only">Сохранение</span>
          </>
        ) : feedback ? (
          <>
            {feedback.failed ? <AlertCircle size={12} /> : <Check size={12} />}
            <span className={feedback.failed ? "" : "sr-only"}>
              {feedback.message}
            </span>
          </>
        ) : null}
      </span>
    </div>
  );
}
