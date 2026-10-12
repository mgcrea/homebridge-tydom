import { describe, expect, it } from "vitest";
import type { AccessoryDeps } from "../src/accessories/base.js";
import { createSecuritySystemSensorsAccessory } from "../src/accessories/security-system-sensors-accessory.js";
import { createAccessoryHarness } from "./accessory-harness.js";

/** One opening detector, as the panel's `label` command lists it. */
const LABELS = [
  {
    products: [
      { id: 41, typeLong: "MDO", nameStd: "DETECTEUR_OUVERTURE", nameCustom: "Front door" },
    ],
  },
];

/**
 * Mount the companion with a `runCommand` that answers `label` from `LABELS`
 * and hands `histo` to the caller, so a test decides how each re-read of the
 * open issues goes.
 */
const mount = (histo: () => Promise<unknown[]>) => {
  const harness = createAccessoryHarness();
  const api = (harness.deps as unknown as { api: Record<string, unknown> }).api;
  api["runCommand"] = async (_d: number, _e: number, name: string) =>
    name === "label" ? LABELS : histo();
  const handler = createSecuritySystemSensorsAccessory(harness.deps as AccessoryDeps);
  return { ...harness, handler };
};

/** Let the setup round trips and any queued push settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("SecuritySystemSensorsAccessory", () => {
  it("reports a failed re-read of the open issues instead of rejecting unhandled", async () => {
    // A push of `systOpenIssue: true` triggers a `histo` round trip. When that
    // failed, the rejection escaped the push handler: Node turns an unhandled
    // rejection into an uncaught exception, and Homebridge answers that by
    // shutting the whole bridge down.
    let fail = false;
    const { handler, accessory, hap, messages } = mount(async () => {
      if (fail) {
        throw new Error("gateway timeout");
      }
      return [];
    });
    await settle();

    fail = true;
    handler.update([{ name: "systOpenIssue", value: true }], "data");
    await settle();

    expect(messages.join("\n")).toMatch(/gateway timeout/);
    const sensor = accessory.getServiceById(hap.Service.ContactSensor, "systOpenIssue_41");
    expect(sensor?.getCharacteristic(hap.Characteristic.ContactSensorState).value).toBe(0);
  });
});
