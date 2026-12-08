import { EditorialIcon } from "@/shared/components/public/EditorialIcon";

import { publicDigitalUnavailableMessage } from "../copy/public";
import { Button, ButtonLink } from "@/shared/components/ui";

type DigitalUnavailableNoticeProps = {
  /** Switches the plan selector to the salon (printed) route. */
  onChoosePrint: () => void;
};

/**
 * Replaces the individual subscription form while email delivery is paused. It
 * states the pause plainly and points to the routes that are still open, so the
 * professional never lands on a dead end.
 */
export function DigitalUnavailableNotice({
  onChoosePrint,
}: DigitalUnavailableNoticeProps) {
  return (
    <div className="bg-transparent p-[clamp(0.25rem,1vw,1rem)]" role="status">
      <span className="inline-flex size-11 items-center justify-center border border-black/25 text-black">
        <EditorialIcon name="info" size={24} />
      </span>
      <p className="editorial-kicker mt-6 text-[var(--text-muted)]">
        Currently paused
      </p>
      <h3 className="mt-3 [font-family:var(--font-editorial-title)] text-[clamp(1.7rem,3.2vw,2.4rem)] font-bold leading-[1] tracking-[-0.02em]">
        Email delivery is paused
      </h3>
      <p className="mt-4 max-w-md text-sm leading-7 text-[var(--text-muted)]">
        {publicDigitalUnavailableMessage}
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Button onClick={onChoosePrint} size="lg">
          Get printed copies
          <EditorialIcon name="print" size={20} />
        </Button>
        <ButtonLink href="/where-to-find" size="lg" variant="secondary">
          <EditorialIcon name="pin" size={20} />
          View distribution directory
        </ButtonLink>
      </div>
    </div>
  );
}
