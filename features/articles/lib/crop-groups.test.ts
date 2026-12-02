import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createDefaultCoverImageSettings, normalizeCoverImageSettings } from "./cover-image-settings";
import { groupedCropSettings, expandCropGroups } from "./crop-groups";
test("two crop families expand without losing placement overrides or stored derivatives",()=>{
  const legacy=createDefaultCoverImageSettings();
  legacy.crops.storyCard={...legacy.crops.storyCard,croppedArea:{x:10,y:10,width:70,height:70},croppedAreaPixels:{x:100,y:100,width:700,height:700}};
  const grouped=groupedCropSettings(legacy);
  assert.ok(grouped.cropOverrides?.includes("storyCard"));
  grouped.cropGroups!.landscape.zoom=2;
  const expanded=expandCropGroups(grouped);
  assert.equal(expanded.crops.homepageFeature.zoom,2);
  assert.equal(expanded.crops.storyCard.zoom,1);
  assert.equal(expanded.crops.portraitRail.zoom,expanded.crops.articleHero.zoom);
  const roundtrip=normalizeCoverImageSettings(JSON.parse(JSON.stringify(expanded)));
  assert.equal(roundtrip.cropGroups?.landscape.zoom,2);
  assert.ok(roundtrip.cropOverrides?.includes("storyCard"));
});
test("removing a manual override reconnects its placement to the shared crop",()=>{
  const settings=groupedCropSettings(createDefaultCoverImageSettings());
  settings.cropOverrides=["storyCard"];
  settings.crops.storyCard={...settings.crops.storyCard,zoom:3};
  settings.cropGroups!.landscape={...settings.cropGroups!.landscape,zoom:1.5};
  assert.equal(expandCropGroups(settings).crops.storyCard.zoom,3);
  settings.cropOverrides=[];
  assert.equal(expandCropGroups(settings).crops.storyCard.zoom,1.5);
});
