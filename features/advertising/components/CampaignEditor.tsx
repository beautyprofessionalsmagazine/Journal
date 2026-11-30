"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  ButtonLink,
  FormField,
  Select,
  ConfirmDialog,
} from "@/shared/components/ui";
import { mutateCampaignAction } from "../server/actions";
import { AdUnit } from "./AdUnit";
import {
  campaignReadiness,
  type Campaign,
  type CampaignInput,
  type Asset,
} from "../lib/model";
const fresh = (): CampaignInput => ({
  name: "",
  advertiser: "",
  format: "section",
  paid: true,
  destination: "",
  alt: "",
  cta: "Learn more",
  desktopAssetId: null,
  mobileAssetId: null,
  posterAssetId: null,
  captionAssetId: null,
  meaningfulAudio: false,
  transcript: "",
  startsAt: new Date().toISOString(),
  endsAt: null,
  countdown: false,
  priority: 0,
  pages: ["home"],
  categories: [],
  articleIds: [],
  slots: [],
  creativeReviewed: false,
});
export function CampaignEditor({
  initial,
  initialAssets,
  initialMessage = "",
  slots,
  categories,
  articles,
}: {
  initial?: Campaign;
  initialAssets: Asset[];
  initialMessage?: string;
  slots: { value: string; label: string }[];
  categories: string[];
  articles: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [baseline] = useState<CampaignInput>(
    initial?.draft || initial?.data || fresh,
  );
  const [data, setData] = useState<CampaignInput>(baseline);
  const [assets, setAssets] = useState(initialAssets);
  const [busy, setBusy] = useState(false),
    [uploads, setUploads] = useState(0),
    [message, setMessage] = useState(initialMessage),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState<"publish" | "archive" | null>(null),
    [leave, setLeave] = useState("");
  const [width, setWidth] = useState(375);
  const dirty =
    JSON.stringify(data) !==
    JSON.stringify(saved?.draft || saved?.data || baseline);
  useEffect(() => {
    if (!dirty) return;
    const unload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[href]");
      if (
        !a ||
        a.target === "_blank" ||
        e.metaKey ||
        e.ctrlKey ||
        a.origin !== location.origin
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      setLeave(a.href);
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  const patch = <K extends keyof CampaignInput>(
    key: K,
    value: CampaignInput[K],
  ) => {
    setData((d) => ({ ...d, [key]: value }));
    setError("");
  };
  async function mutate(
    kind: "save" | "publish" | "pause" | "duplicate" | "archive",
  ) {
    if (busy || uploads) return;
    setBusy(true);
    setError("");
    try {
      const result = await mutateCampaignAction({
        kind,
        id: saved?.id,
        version: saved?.version || 0,
        ...(kind === "save" ? { data } : {}),
      });
      if (result.error) setError(result.error);
      else if (result.campaign) {
        setSaved(result.campaign);
        setData(result.campaign.draft || result.campaign.data);
        setMessage(result.message || "Saved.");
        setConfirm(null);
        if (!saved || kind === "duplicate")
          router.replace(
            `/admin/advertising/${result.campaign.id}?saved=${kind === "duplicate" ? "copy" : "draft"}`,
          );
        router.refresh();
      }
    } catch {
      setError(
        "Connection interrupted. Your changes are still here. Reload before retrying if the previous save may have completed.",
      );
    } finally {
      setBusy(false);
    }
  }
  const desktop = assets.find((a) => a.id === data.desktopAssetId);
  const selected = {
    campaign: {
      id: saved?.id || "preview",
      state: "draft" as const,
      version: saved?.version || 0,
      data,
      updatedAt: new Date(),
    },
    slot: data.slots[0] || "preview",
    desktop: desktop!,
    mobile: assets.find((a) => a.id === data.mobileAssetId) || null,
    poster: assets.find((a) => a.id === data.posterAssetId) || null,
    captions: assets.find((a) => a.id === data.captionAssetId) || null,
  };
  const field = (
    key: "name" | "advertiser" | "destination" | "alt" | "cta",
    label: string,
  ) => (
    <FormField key={key} id={`campaign-${key}`} label={label}>
      <input
        className="input-control"
        id={`campaign-${key}`}
        value={data[key]}
        onChange={(e) => patch(key, e.target.value)}
      />
    </FormField>
  );
  return (
    <div className="campaign-editor">
      <div className="campaign-actions">
        <span>
          {dirty ? "Unsaved changes" : saved ? "Saved draft" : "New campaign"}
          {saved ? ` · Revision ${saved.version}` : ""}
        </span>
        <Button
          onClick={() => void mutate("save")}
          isLoading={busy}
          disabled={!!uploads}
        >
          Save draft
        </Button>
        <Button
          variant="secondary"
          disabled={!saved || dirty || busy || !!uploads}
          onClick={() => setConfirm("publish")}
        >
          Publish / Schedule
        </Button>
        {saved?.state === "active" && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => void mutate("pause")}
          >
            Pause
          </Button>
        )}
        {saved && (
          <>
            <Button
              variant="text"
              disabled={dirty || busy}
              onClick={() => void mutate("duplicate")}
            >
              Duplicate
            </Button>
            <Button
              variant="text"
              disabled={busy}
              onClick={() => setConfirm("archive")}
            >
              Archive
            </Button>
          </>
        )}
      </div>
      <div className="min-h-10 py-3" aria-live="polite">
        {message && <p role="status">{message}</p>}
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
      </div>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void mutate("save");
        }}
        className="campaign-form"
      >
        <fieldset disabled={busy}>
          <legend>Campaign identity</legend>
          <div className="campaign-fields">
            {field("name", "Campaign name")}
            {field("advertiser", "Advertiser / organizer")}
            <Select
              label="Format"
              value={data.format}
              onChange={(v) => patch("format", v as CampaignInput["format"])}
              options={[
                { value: "top", label: "Top promotion" },
                { value: "section", label: "Between sections" },
                { value: "inline", label: "In article" },
                { value: "video", label: "Video" },
              ]}
            />
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={data.paid}
                onChange={(e) => patch("paid", e.target.checked)}
              />
              Paid placement (Advertisement label)
            </label>
          </div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Creative assets</legend>
          <p className="mb-4 text-sm">
            JPG, PNG, WebP, AVIF, GIF or MP4 H.264 · max 4 MB · video max 30
            seconds. Original bytes are retained. GIFs get a static fallback.
            Review rights, flashing, lettering and mobile readability before
            publishing.
          </p>
          <div className="campaign-fields">
            {(
              [
                "desktopAssetId",
                "mobileAssetId",
                "posterAssetId",
                "captionAssetId",
              ] as const
            ).map((key, i) => (
              <AssetPicker
                key={key}
                label={
                  [
                    "Main creative",
                    "Mobile artwork",
                    "Video poster",
                    "Video captions (WebVTT)",
                  ][i]
                }
                value={data[key]}
                assets={assets}
                onChange={(id) => patch(key, id)}
                onAsset={(asset) => {
                  setAssets((a) => [asset, ...a]);
                  patch(key, asset.id);
                }}
                onBusy={(value) =>
                  setUploads((n) => Math.max(0, n + (value ? 1 : -1)))
                }
              />
            ))}
            {field("alt", "Alternative text")}
            <label className="flex gap-3 items-center">
              <input
                type="checkbox"
                checked={data.meaningfulAudio}
                onChange={(e) => patch("meaningfulAudio", e.target.checked)}
              />
              Video contains meaningful speech or audio
            </label>
            <FormField id="campaign-transcript" label="Video transcript">
              <textarea
                className="input-control min-h-32 resize-none"
                id="campaign-transcript"
                value={data.transcript}
                onChange={(e) => patch("transcript", e.target.value)}
              />
            </FormField>
          </div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Destination</legend>
          <div className="campaign-fields">
            {field("destination", "HTTPS destination")}
            {field("cta", "Link label")}
          </div>
          {data.destination.startsWith("https://") && (
            <a
              className="inline-block py-3 underline break-all"
              href={data.destination}
              target="_blank"
              rel="noopener noreferrer"
            >
              Preview destination: {data.destination} ↗
            </a>
          )}
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Placement and targeting</legend>
          <p className="mb-4 text-sm">
            All formats compete for two units total per page. Highest priority
            wins; equal priorities use start time then campaign ID. A campaign
            appears once per page. Hidden sections and short articles may leave
            fewer eligible slots.
          </p>
          <div className="campaign-checks">
            {(["home", "article", "category", "other"] as const).map((page) => (
              <label key={page}>
                <input
                  type="checkbox"
                  checked={data.pages.includes(page)}
                  onChange={(e) =>
                    patch(
                      "pages",
                      e.target.checked
                        ? [...data.pages, page]
                        : data.pages.filter((v) => v !== page),
                    )
                  }
                />
                {page}
              </label>
            ))}
          </div>
          <div className="campaign-checks">
            {slots.map((slot) => (
              <label key={slot.value}>
                <input
                  type="checkbox"
                  checked={data.slots.includes(slot.value)}
                  onChange={(e) =>
                    patch(
                      "slots",
                      e.target.checked
                        ? [...data.slots, slot.value]
                        : data.slots.filter((v) => v !== slot.value),
                    )
                  }
                />
                {slot.label}
              </label>
            ))}
          </div>
          <details className="py-4">
            <summary>Limit to categories or articles (optional)</summary>
            <p className="my-3 text-sm">
              Empty lists target all. When both lists contain values, both
              conditions must match.
            </p>
            <div className="campaign-checks">
              {categories.map((category) => (
                <label key={category}>
                  <input
                    type="checkbox"
                    checked={data.categories.includes(category)}
                    onChange={(e) =>
                      patch(
                        "categories",
                        e.target.checked
                          ? [...data.categories, category]
                          : data.categories.filter((v) => v !== category),
                      )
                    }
                  />
                  {category}
                </label>
              ))}
            </div>
            <div className="campaign-targets">
              {articles.map((article) => (
                <label className="flex gap-3 py-2" key={article.id}>
                  <input
                    type="checkbox"
                    checked={data.articleIds.includes(article.id)}
                    onChange={(e) =>
                      patch(
                        "articleIds",
                        e.target.checked
                          ? [...data.articleIds, article.id]
                          : data.articleIds.filter((v) => v !== article.id),
                      )
                    }
                  />
                  {article.title}
                </label>
              ))}
            </div>
          </details>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Schedule · UTC</legend>
          <div className="campaign-fields">
            <FormField id="campaign-start" label="Starts at (UTC)">
              <input
                className="input-control"
                id="campaign-start"
                type="datetime-local"
                value={data.startsAt.slice(0, 16)}
                onChange={(e) => {
                  if (e.target.value)
                    patch("startsAt", `${e.target.value}:00.000Z`);
                }}
              />
            </FormField>
            <FormField id="campaign-end" label="Ends at (UTC, optional)">
              <input
                className="input-control"
                id="campaign-end"
                type="datetime-local"
                value={data.endsAt?.slice(0, 16) || ""}
                onChange={(e) =>
                  patch(
                    "endsAt",
                    e.target.value ? `${e.target.value}:00.000Z` : null,
                  )
                }
              />
            </FormField>
            <FormField id="campaign-priority" label="Priority (0–100)">
              <input
                className="input-control"
                id="campaign-priority"
                type="number"
                min={0}
                max={100}
                value={data.priority}
                onChange={(e) => patch("priority", Number(e.target.value))}
              />
            </FormField>
            {data.format === "top" && (
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={data.countdown}
                  onChange={(e) => patch("countdown", e.target.checked)}
                />
                Show countdown to the real end date
              </label>
            )}
          </div>
          <p className="mt-3 text-sm">
            Start is inclusive; end is exclusive. Expiry stops new delivery. An
            already open placement retains its space and shows “ended.”
          </p>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>Review</legend>
          <label className="flex gap-3">
            <input
              type="checkbox"
              checked={data.creativeReviewed}
              onChange={(e) => patch("creativeReviewed", e.target.checked)}
            />
            I reviewed usage rights, readable desktop/mobile artwork, no
            flashing, and synchronized captions for meaningful audio.
          </label>
          <ul className="my-4 list-disc pl-5 text-sm">
            {campaignReadiness(data, assets).map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </fieldset>
      </form>
      {desktop && (
        <section>
          <h2 className="text-xl">Creative preview · current edits</h2>
          <p className="text-sm">
            Save the draft to update the in-page preview below.
          </p>
          <div className="overflow-auto">
            <div style={{ width, maxWidth: "100%" }}>
              <AdUnit ad={selected} preview />
            </div>
          </div>
        </section>
      )}
      <section className="mt-6">
        <div className="flex flex-wrap gap-3 items-center">
          <h2 className="text-xl">Saved draft in page</h2>
          <Button
            variant="text"
            aria-pressed={width === 375}
            onClick={() => setWidth(375)}
          >
            Mobile
          </Button>
          <Button
            variant="text"
            aria-pressed={width === 1024}
            onClick={() => setWidth(1024)}
          >
            Desktop
          </Button>
        </div>
        {saved ? (
          <>
            <p className="my-3 text-sm">
              Includes competing campaigns and the page cap. Preview time is the
              later of now or this campaign’s start.
            </p>
            <div className="flex gap-4 py-3">
              <ButtonLink
                variant="secondary"
                target="_blank"
                href={`/admin/advertising/preview?id=${saved.id}`}
              >
                Open homepage preview
              </ButtonLink>
              <ButtonLink
                variant="secondary"
                target="_blank"
                href={`/admin/advertising/preview?id=${saved.id}&page=article`}
              >
                Open article preview
              </ButtonLink>
            </div>
            <div className="overflow-auto border">
              <iframe
                key={`${saved.version}-${width}`}
                title="Saved campaign in homepage"
                src={`/admin/advertising/preview?id=${saved.id}`}
                width={width}
                height={720}
                style={{ maxWidth: "none" }}
              />
            </div>
          </>
        ) : (
          <p className="py-4">Save a draft to preview its placement.</p>
        )}
      </section>
      <ConfirmDialog
        open={!!confirm}
        title={
          confirm === "publish"
            ? "Publish this campaign?"
            : "Archive this campaign?"
        }
        description={
          confirm === "publish"
            ? "The saved draft becomes eligible at its UTC start time, subject to targeting and the two-unit page limit."
            : "This stops new delivery. Assets and campaign history are retained."
        }
        confirmLabel={
          confirm === "publish" ? "Publish / Schedule" : "Archive campaign"
        }
        cancelLabel="Keep editing"
        intent={confirm === "publish" ? "primary" : "destructive"}
        isPending={busy}
        error={error}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void mutate(confirm!)}
      />
      <ConfirmDialog
        open={!!leave}
        title="Leave unsaved changes?"
        description="Your local campaign changes will be lost."
        confirmLabel="Leave"
        cancelLabel="Keep editing"
        onCancel={() => setLeave("")}
        onConfirm={() => {
          const destination = leave;
          setData(saved?.draft || saved?.data || data);
          setLeave("");
          router.push(destination);
        }}
      />
    </div>
  );
}
function AssetPicker({
  label,
  value,
  assets,
  onChange,
  onAsset,
  onBusy,
}: {
  label: string;
  value: string | null;
  assets: Asset[];
  onChange: (id: string | null) => void;
  onAsset: (a: Asset) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [progress, setProgress] = useState<number | null>(null),
    [error, setError] = useState("");
  async function upload(file: File) {
    setError("");
    setProgress(0);
    onBusy(true);
    const form = new FormData();
    form.set("file", file);
    try {
      const asset = await new Promise<Asset>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/advertising/upload");
        xhr.timeout = 90000;
        xhr.ontimeout = () =>
          reject(
            new Error("Upload timed out. Choose the file again to retry."),
          );
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable)
            setProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onerror = () =>
          reject(
            new Error("Upload interrupted. Choose the file again to retry."),
          );
        xhr.onload = () => {
          try {
            const body = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300) resolve(body.asset);
            else reject(new Error(body.error || "Upload failed."));
          } catch {
            reject(new Error("Upload failed. Please retry."));
          }
        };
        xhr.send(form);
      });
      onAsset(asset);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setProgress(null);
      onBusy(false);
    }
  }
  const asset = assets.find((a) => a.id === value);
  return (
    <div>
      <Select
        label={label}
        value={value || ""}
        onChange={(v) => onChange(v || null)}
        options={[
          { value: "", label: "No asset" },
          ...assets.map((a) => ({
            value: a.id,
            label: `${a.kind} · ${a.width}×${a.height} · ${Math.round(a.bytes / 1024)} KB · ${a.id.slice(0, 8)}`,
          })),
        ]}
      />
      <label className="my-3 block text-sm">
        Upload {label.toLowerCase()}
        <input
          className="mt-2 block w-full text-sm"
          aria-label={`Upload ${label}`}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,.vtt"
          disabled={progress !== null}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = "";
          }}
        />
      </label>
      {progress !== null && (
        <p role="status">
          {progress < 100
            ? `Uploading ${progress}%`
            : "Validating and storing…"}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
      {asset && (
        <p className="text-xs">
          {asset.mime} · {asset.width} × {asset.height} ·{" "}
          {asset.bytes.toLocaleString("en-US")} bytes
          {asset.duration ? ` · ${asset.duration}s` : ""}
        </p>
      )}
    </div>
  );
}
