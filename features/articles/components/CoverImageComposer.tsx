"use client";

import { Checkbox } from "@/shared/components/ui/Checkbox";
import NextImage from "next/image";
import {
  Grid3X3,
  Image as ImageIcon,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Undo2,
  Crosshair,
} from "lucide-react";
import Cropper, { type Area } from "react-easy-crop";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  createDefaultCrop,
  resolveCoverCrop,
  type CoverCropMetadata,
  type CoverImagePlacement,
  type CoverImageSettings,
} from "../lib/cover-image-settings";
import {
  groupedCropSettings,
  expandCropGroups,
  effectiveGroupCrop,
  type CropGroup,
} from "../lib/crop-groups";
import {
  COVER_PLACEMENT_LIST,
  PANORAMA,
  coverFrameProps,
  formatPlacementSize,
  getCoverPlacement,
  isPositiveArea,
} from "../lib/cover-placements";
import { CoverCropImage } from "./CoverCropImage";
import { Button, Modal, ConfirmDialog } from "@/shared/components/ui";
type NaturalSize = { width: number; height: number };
const labels: Record<CoverImagePlacement, string> = {
  homepageFeature: "Главная",
  storyCard: "Карточка статьи",
  portraitRail: "Боковая подборка",
  articleHero: "Обложка статьи",
  socialShare: "Соцсети",
};
export function CoverImageComposer({
  imageUrl,
  onApply,
  onOpenChange,
  value,
  panorama = false,
}: {
  panorama?: boolean;
  imageUrl: string;
  onApply: (settings: CoverImageSettings) => void;
  onOpenChange: (open: boolean) => void;
  value: CoverImageSettings;
}) {
  const [settings, setSettings] = useState(() => groupedCropSettings(value));
  const [selected, setSelected] = useState<CropGroup | CoverImagePlacement>(
    "landscape",
  );
  const [advanced, setAdvanced] = useState(false);
  const [grid, setGrid] = useState(true);
  const [original, setOriginal] = useState(false);
  const [revision, setRevision] = useState(0);
  const [ready, setReady] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [touched, setTouched] = useState(false);
  const [past, setPast] = useState<CoverImageSettings[]>([]);
  const naturalSize = useImageNaturalSize(imageUrl);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const group =
    selected === "landscape" || selected === "portrait" ? selected : null;
  const placement = group
    ? group === "landscape"
      ? "homepageFeature"
      : "articleHero"
    : (selected as CoverImagePlacement);
  const definition = panorama ? PANORAMA : getCoverPlacement(placement);
  const expanded = useMemo(() => expandCropGroups(settings), [settings]);
  const framed = useMemo(
    () => (naturalSize ? frameAllCrops(expanded, naturalSize) : expanded),
    [expanded, naturalSize],
  );
  const crop =
    group && naturalSize
      ? resolveCoverCrop(
          settings.cropGroups![group],
          definition.id,
          naturalSize.width,
          naturalSize.height,
        )
      : framed.crops[placement];
  const custom = settings.cropOverrides?.includes(placement);
  const editable = Boolean(group || custom);
  const dirty =
    touched &&
    JSON.stringify(settings) !== JSON.stringify(groupedCropSettings(value));
  const title = panorama ? "Широкая секция" : group
    ? group === "landscape"
      ? "Горизонтальный · 4:3"
      : "Вертикальный · 4:5"
    : labels[placement];
  function change(next: CoverImageSettings, remember = true) {
    if (JSON.stringify(next) === JSON.stringify(settings)) return;
    if (remember) setTouched(true);
    if (remember) setPast((p) => [...p.slice(-30), settings]);
    setSettings(next);
  }
  function patchCrop(patch: Partial<CoverCropMetadata>, remember = true) {
    if (!editable) return;
    const next = {
      ...settings,
      cropGroups: { ...settings.cropGroups! },
      crops: { ...settings.crops },
    };
    if (group) next.cropGroups[group] = { ...crop, ...patch };
    else next.crops[placement] = { ...crop, ...patch };
    change(next, remember);
  }
  function select(next: typeof selected) {
    setSelected(next);
    setOriginal(false);
    setRevision((r) => r + 1);
  }
  function close() {
    if (dirty) setDiscard(true);
    else onOpenChange(false);
  }
  function thumbnail(
    id: CoverImagePlacement,
    caption: string,
    onClick: () => void,
    pressed: boolean,
    base?: CropGroup,
  ) {
    return (
      <Button
        key={caption}
        variant="tertiary"
        className="crop-atlas-card"
        aria-pressed={pressed}
        onClick={onClick}
      >
        <span className="crop-atlas-thumb">
          <span {...coverFrameProps(id)}>
            {settings.presentation === "artwork" ? (
              <NextImage
                src={imageUrl}
                alt=""
                fill
                sizes="200px"
                className="object-contain"
              />
            ) : naturalSize ? (
              <CoverCropImage
                alt=""
                imageUrl={imageUrl}
                crop={
                  base
                    ? resolveCoverCrop(
                        settings.cropGroups![base],
                        id,
                        naturalSize.width,
                        naturalSize.height,
                      )
                    : framed.crops[id]
                }
                placement={id}
                naturalSize={naturalSize}
              />
            ) : null}
          </span>
        </span>
        <strong>{caption}</strong>
        <small>
          {!base && settings.cropOverrides?.includes(id)
            ? "Свой кроп"
            : id === "socialShare"
              ? "16:9"
              : getCoverPlacement(id).aspect > 1
                ? "4:3"
                : "4:5"}
        </small>
      </Button>
    );
  }
  return (
    <>
      <Modal
        open
        onClose={close}
        title="Кадрирование обложки"
        className="crop-atlas"
        actions={
          <span className="text-xs text-[var(--text-muted)]">
            {dirty ? "Есть изменения" : "Сохранено"}
          </span>
        }
      >
        {!panorama && <div className="crop-atlas-overview">
          <div className="crop-atlas-bases">
            {thumbnail(
              "homepageFeature",
              "Горизонтальный · 4:3",
              () => select("landscape"),
              selected === "landscape",
              "landscape",
            )}
            {thumbnail(
              "articleHero",
              "Вертикальный · 4:5",
              () => select("portrait"),
              selected === "portrait",
              "portrait",
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={advanced}
            onClick={() => {
              setAdvanced(!advanced);
              if (advanced) select("landscape");
            }}
          >
            Отдельные размещения{" "}
            {settings.cropOverrides?.length
              ? `· ${settings.cropOverrides.length}`
              : ""}
          </Button>
          {advanced && (
            <div className="crop-atlas-placements">
              {COVER_PLACEMENT_LIST.map((p) =>
                thumbnail(
                  p.id,
                  labels[p.id],
                  () => select(p.id),
                  selected === p.id,
                ),
              )}
            </div>
          )}
        </div>}
        <div className="crop-atlas-workspace">
          <section className="crop-atlas-stage">
            <header>
              <div>
                <h3>{title}</h3>
                <small>{panorama ? `${definition.width} × ${definition.height}` : formatPlacementSize(placement)}</small>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Сетка третей"
                  title="Сетка третей"
                  aria-pressed={grid}
                  onClick={() => setGrid(!grid)}
                >
                  <Grid3X3 size={17} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Показать оригинал"
                  title="Показать оригинал"
                  aria-pressed={original}
                  onClick={() => setOriginal(!original)}
                >
                  <ImageIcon size={17} />
                </Button>
              </div>
            </header>
            <div
              className="cover-crop-stage crop-atlas-canvas"
              style={{ "--crop-aspect": definition.aspect } as CSSProperties}
            >
              {/* Keep thirds visible from the first paint, including whole-image
                  mode and while the source is decoding. The interactive cropper
                  draws its own grid once the crop frame is available. */}
              {grid && !original &&
                (settings.presentation === "artwork" || !ready || !naturalSize) && (
                  <div className="cover-crop-initial-grid reactEasyCrop_CropAreaGrid" aria-hidden="true" />
                )}
              {original || settings.presentation === "artwork" ? (
                <NextImage
                  src={imageUrl}
                  fill
                  alt="Оригинал обложки"
                  sizes="80vw"
                  className="object-contain"
                />
              ) : ready && naturalSize ? (
                <Cropper
                  key={`${selected}-${revision}`}
                  image={imageUrl}
                  aspect={definition.aspect}
                  crop={{ x: crop.x, y: crop.y }}
                  zoom={crop.zoom}
                  rotation={crop.rotation}
                  initialCroppedAreaPercentages={crop.croppedArea}
                  minZoom={1}
                  maxZoom={3}
                  restrictPosition
                  roundCropAreaPixels
                  showGrid={grid}
                  disableAutomaticStylesInjection
                  classes={{
                    containerClassName: "cover-cropper",
                    mediaClassName: "cover-cropper-media",
                    cropAreaClassName: "cover-cropper-frame",
                  }}
                  cropperProps={{
                    "aria-label": `Кадрирование: ${title}`,
                    role: "application",
                  }}
                  onCropChange={(point) => {
                    if (Number.isFinite(point.x) && Number.isFinite(point.y))
                      patchCrop(point, false);
                  }}
                  onZoomChange={(zoom) => patchCrop({ zoom }, false)}
                  onCropAreaChange={(area, pixels) => {
                    if (
                      isPositiveArea(area) &&
                      isPositiveArea(pixels) &&
                      (!areasEqual(crop.croppedArea, area) ||
                        !areasEqual(crop.croppedAreaPixels, pixels))
                    )
                      patchCrop(
                        {
                          croppedArea: roundArea(area, 4),
                          croppedAreaPixels: roundArea(pixels, 0),
                        },
                        false,
                      );
                  }}
                  onInteractionStart={() => {
                    setTouched(true);
                    setPast((p) => [...p.slice(-30), settings]);
                  }}
                  onTouchRequest={() => editable}
                  onWheelRequest={() => editable}
                  style={{
                    containerStyle: {
                      pointerEvents: editable ? "auto" : "none",
                      touchAction: "none",
                    },
                  }}
                />
              ) : (
                <p className="p-8 text-white" role="status">
                  Загрузка изображения…
                </p>
              )}
            </div>
          </section>
          <aside className="crop-atlas-tools">
            {!group && (
              <label className="crop-override">
                <Checkbox
                  
                  checked={Boolean(custom)}
                  onChange={(e) => {
                    const overrides = settings.cropOverrides || [];
                    change({
                      ...settings,
                      crops: {
                        ...settings.crops,
                        [placement]: effectiveGroupCrop(settings, placement),
                      },
                      cropOverrides: e.target.checked
                        ? [...overrides, placement]
                        : overrides.filter((p) => p !== placement),
                    });
                    setRevision((r) => r + 1);
                  }}
                />
                Настроить отдельно
              </label>
            )}
            <div>
              <h3>Кадрирование</h3>
              <div className="flex gap-2 mt-2">
                <Button
                  variant="secondary"
                  aria-pressed={settings.presentation !== "artwork"}
                  onClick={() =>
                    change({ ...settings, presentation: undefined })
                  }
                >
                  Заполнить
                </Button>
                <Button
                  variant="secondary"
                  aria-pressed={settings.presentation === "artwork"}
                  onClick={() =>
                    change({ ...settings, presentation: "artwork" })
                  }
                >
                  Целиком
                </Button>
              </div>
            </div>
            <fieldset
              disabled={
                !editable || settings.presentation === "artwork" || original
              }
            >
              <label htmlFor="cover-crop-zoom">
                Масштаб <span>{crop.zoom.toFixed(2)}×</span>
              </label>
              <div className="crop-zoom">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Уменьшить"
                  onClick={() =>
                    patchCrop({ zoom: Math.max(1, crop.zoom - 0.1) })
                  }
                >
                  <Minus size={16} />
                </Button>
                <input
                  id="cover-crop-zoom"
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={crop.zoom}
                  onPointerDown={() =>
                    setPast((p) => [...p.slice(-30), settings])
                  }
                  onChange={(e) => {
                    setTouched(true);
                    patchCrop({ zoom: Number(e.target.value) }, false);
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Увеличить"
                  onClick={() =>
                    patchCrop({ zoom: Math.min(3, crop.zoom + 0.1) })
                  }
                >
                  <Plus size={16} />
                </Button>
              </div>
              <h3>Поворот</h3>
              <div className="flex gap-2">
                {[-90, 90].map((degrees) => (
                  <Button
                    key={degrees}
                    variant="secondary"
                    aria-label={
                      degrees < 0 ? "Повернуть влево" : "Повернуть вправо"
                    }
                    onClick={() => {
                      patchCrop(createDefaultCrop(crop.rotation + degrees));
                      setRevision((r) => r + 1);
                    }}
                  >
                    {degrees < 0 ? (
                      <RotateCcw size={16} />
                    ) : (
                      <RotateCw size={16} />
                    )}
                    90°
                  </Button>
                ))}
              </div>
              <Button
                variant="ghost"
                onClick={() => {
                  patchCrop(createDefaultCrop(crop.rotation));
                  setRevision((r) => r + 1);
                }}
              >
                <Crosshair size={16} />
                По центру
              </Button>
            </fieldset>
            <Button
              variant="ghost"
              disabled={!past.length}
              onClick={() => {
                setSettings(past.at(-1)!);
                setPast((p) => p.slice(0, -1));
                setRevision((r) => r + 1);
              }}
            >
              <Undo2 size={16} />
              Отменить изменение
            </Button>
          </aside>
        </div>
        <footer className="crop-atlas-footer">
          <span>Оригинал остаётся без изменений</span>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={close}>
              Отмена
            </Button>
            <Button
              disabled={!naturalSize}
              onClick={() => {
                onApply(
                  panorama ? settings : frameAllCrops(expandCropGroups(settings), naturalSize!),
                );
                onOpenChange(false);
              }}
            >
              Применить
            </Button>
          </div>
        </footer>
      </Modal>
      <ConfirmDialog
        open={discard}
        title="Отменить кадрирование?"
        description="Несохранённые изменения кропов будут потеряны."
        confirmLabel="Отменить изменения"
        cancelLabel="Продолжить"
        onConfirm={() => onOpenChange(false)}
        onCancel={() => setDiscard(false)}
      />
    </>
  );
}
/**
 * The upright (EXIF-applied) size the browser decodes, which is also what
 * react-easy-crop measures and what Sharp's autoOrient() produces.
 */
function useImageNaturalSize(url: string) {
  const [size, setSize] = useState<(NaturalSize & { url: string }) | null>(
    null,
  );

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      if (image.naturalWidth > 0 && image.naturalHeight > 0) {
        setSize({
          url,
          width: image.naturalWidth,
          height: image.naturalHeight,
        });
      }
    };
    image.src = url;
    return () => {
      image.onload = null;
    };
  }, [url]);

  return size?.url === url ? size : null;
}

function frameAllCrops(
  settings: CoverImageSettings,
  naturalSize: NaturalSize,
): CoverImageSettings {
  const next = cloneSettings(settings);
  for (const placement of COVER_PLACEMENT_LIST) {
    next.crops[placement.id] = resolveCoverCrop(
      next.crops[placement.id],
      placement.id,
      naturalSize.width,
      naturalSize.height,
    );
  }
  return next;
}

function cloneSettings(settings: CoverImageSettings): CoverImageSettings {
  return {
    ...settings,
    crops: Object.fromEntries(
      COVER_PLACEMENT_LIST.map((placement) => [
        placement.id,
        { ...settings.crops[placement.id] },
      ]),
    ) as CoverImageSettings["crops"],
    generatedImages: { ...settings.generatedImages },
  };
}

function areasEqual(left: Area, right: Area) {
  return (
    Math.abs(left.x - right.x) < 0.01 &&
    Math.abs(left.y - right.y) < 0.01 &&
    Math.abs(left.width - right.width) < 0.01 &&
    Math.abs(left.height - right.height) < 0.01
  );
}

function roundArea(area: Area, decimalPlaces: number): Area {
  const factor = 10 ** decimalPlaces;
  return {
    x: Math.round(area.x * factor) / factor,
    y: Math.round(area.y * factor) / factor,
    width: Math.round(area.width * factor) / factor,
    height: Math.round(area.height * factor) / factor,
  };
}
