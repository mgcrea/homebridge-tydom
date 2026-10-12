import createDebug from "debug";
import { afterEach, describe, expect, it } from "vitest";
import { enableDebug } from "../src/platform/trace.js";

describe("enableDebug", () => {
  afterEach(() => {
    createDebug.disable();
  });

  it("adds the plugin's namespace to those DEBUG already enables", () => {
    // The README's protocol trace is DEBUG=homebridge-tydom,tydom-client;
    // tydom-client shares this debug instance, so replacing the namespaces
    // would silence exactly the log a bug report needs.
    createDebug.enable("tydom-client");

    enableDebug();

    expect(createDebug.enabled("tydom-client")).toBe(true);
    expect(createDebug.enabled("homebridge-tydom")).toBe(true);
  });
});
