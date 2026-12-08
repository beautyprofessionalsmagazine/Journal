import assert from "node:assert/strict";
import test from "node:test";
import { getSubscriptionPlans, getSubscriptionReadingAction } from "../copy/public";
import { emptySubscriptionFormValues, type SubscriptionFormState } from "../types/subscription";
import { getSubscriptionFieldErrors, validateSubscription } from "../validation/subscription-validation";
import { createSubscriptionDrafts, getCurrentSubscriptionError, updateSubscriptionDrafts } from "./form-state";

test("server errors survive a first edit and a later invalid resubmission", () => {
  const first = { ...emptySubscriptionFormValues, email: "invalid-first" };
  const parsed = validateSubscription("salon", first);
  assert.equal(parsed.success, false);
  if (parsed.success) return;
  const response: SubscriptionFormState = {
    status: "error", submittedValues: first,
    fieldErrors: getSubscriptionFieldErrors(parsed.error, "en"),
  };
  assert.equal(getCurrentSubscriptionError(response, first, "email"), "Enter a valid email address.");
  const edited = { ...first, email: "invalid-second" };
  assert.equal(getCurrentSubscriptionError(response, edited, "email"), undefined);
  const retry = validateSubscription("salon", edited);
  assert.equal(retry.success, false);
  if (retry.success) return;
  const freshResponse: SubscriptionFormState = {
    status: "error", submittedValues: edited,
    fieldErrors: getSubscriptionFieldErrors(retry.error, "en"),
  };
  assert.equal(getCurrentSubscriptionError(freshResponse, edited, "email"), "Enter a valid email address.");
  assert.equal(getCurrentSubscriptionError(freshResponse, { ...edited, email: "reader@example.com" }, "email"), undefined);
});

test("format switching shares contact details while retaining separate organization/package drafts", () => {
  const initial = createSubscriptionDrafts();
  const salon = updateSubscriptionDrafts(initial, "salon", {
    ...initial.salon, organizationName: "Salon draft", contactPerson: "Reader", email: "draft@example.com",
    addressLine1: "123 Example St", city: "Los Angeles", state: "CA", zipCode: "90017", copies: "5",
  });
  assert.equal(salon.school.contactPerson, "Reader");
  assert.equal(salon.school.addressLine1, "123 Example St");
  assert.equal(salon.school.email, "draft@example.com");
  assert.equal(salon.school.organizationName, "");
  assert.equal(salon.school.copies, "");
  const school = updateSubscriptionDrafts(salon, "school", {
    ...salon.school, organizationName: "School draft", organizationType: "beauty_school", copies: "25", city: "Pasadena",
  });
  assert.equal(school.salon.organizationName, "Salon draft");
  assert.equal(school.salon.copies, "5");
  assert.equal(school.salon.city, "Pasadena");
  assert.equal(school.school.organizationName, "School draft");
  assert.equal(school.school.copies, "25");
  assert.deepEqual(initial, createSubscriptionDrafts(), "updates do not mutate prior drafts");
  assert.equal(createSubscriptionDrafts().salon.email, "", "an explicit new request can clear all drafts");
});

test("paused individual offers contain no active email benefits, enabled service keeps its real offer", () => {
  const paused = getSubscriptionPlans(false);
  assert.equal(paused[0].type, "salon");
  const individual = paused.find((plan) => plan.type === "individual")!;
  assert.match(individual.description, /not currently available/);
  assert.doesNotMatch(JSON.stringify(individual), /Cancel at any time|Issues and news by email|Free delivery by email/);
  const enabled = getSubscriptionPlans(true);
  assert.equal(enabled[0].type, "individual");
  assert.ok(enabled[0].points.includes("Issues and news by email"));
});

test("issue actions are truthful for both empty and populated edition inventories", () => {
  assert.deepEqual(getSubscriptionReadingAction(false), { href: "/articles", label: "Read the latest stories" });
  assert.deepEqual(getSubscriptionReadingAction(true), { href: "/current-issue", label: "See the current issue" });
});
