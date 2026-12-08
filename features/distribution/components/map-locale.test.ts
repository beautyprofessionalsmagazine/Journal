import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DistributionMap } from "./DistributionMap";
import type { DistributionLocation } from "../types/distribution";

const locations: DistributionLocation[] = [
  { id: "california", name: "Fixture Salon", kind: "salon", organizationType: "salon", addressLine1: "123 Fixture Street", addressLine2: null, city: "Los Angeles", stateCode: "CA", stateName: "California", zipCode: "90001" },
  { id: "new-york", name: "Fixture School", kind: "school", organizationType: null, addressLine1: "456 Fixture Street", addressLine2: null, city: "New York", stateCode: "NY", stateName: "New York", zipCode: "10001" },
];

describe("distribution map locale boundary", () => {
  it("renders English controls, state accessible names, categories and partner fallback", () => {
    const html = renderToStaticMarkup(createElement(DistributionMap, { locations, locale: "en" }));
    assert.doesNotMatch(html, /[А-Яа-яЁё]/);
    for (const text of ["State, city, or ZIP Code", "California: 1 location", "2 locations", "Select a state on the map.", "No listed locations", "Salon · Official Distribution Partner", "Distribution partner", "123 Fixture Street"]) {
      assert.ok(html.includes(text), `Missing public map text: ${text}`);
    }
  });

  it("retains the selected-state filter and names its selected state", () => {
    const html = renderToStaticMarkup(createElement(DistributionMap, { locations, locale: "en", focusId: "new-york" }));
    assert.match(html, /New York: 1 location" aria-pressed="true"/);
    assert.match(html, /1 location/);
    assert.match(html, /Reset filters/);
    assert.ok(html.includes("Fixture School"));
    assert.ok(!html.includes("Fixture Salon"));
  });

  it("has an honest English empty state and preserves Russian admin copy", () => {
    const empty = renderToStaticMarkup(createElement(DistributionMap, { locations: [], locale: "en" }));
    assert.match(empty, /No approved locations are listed yet/);
    assert.doesNotMatch(empty, /[А-Яа-яЁё]/);
    const admin = renderToStaticMarkup(createElement(DistributionMap, { locations, locale: "ru" }));
    assert.match(admin, /Штат, город или почтовый индекс/);
    assert.match(admin, /Салон · Официальный партнёр распространения/);
    assert.match(admin, /Выберите штат на карте/);
  });
});
