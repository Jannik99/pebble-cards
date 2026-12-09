// Chat-Karte, Chat-Leiste und Assistenten-Bereich ohne Better Assist: keine Fehler, keine toten Knöpfe.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { fakeHass } from "./fake-hass.js";

window.loadCardHelpers = async () => ({ createCardElement: () => document.createElement("div") });
if (!customElements.get("pebble-chat-card"))
  new Function(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../dist/pebble-cards.js"), "utf8"))();

const warte = (ms = 50) => new Promise((r) => setTimeout(r, ms));

/** HA ohne Better Assist; assist_pipeline/run antwortet mit einem gestreamten Text. */
function hassMitPipeline() {
  const hass = fakeHass();
  hass.connection.subscribeMessage = async (cb, msg) => {
    if (msg.type === "assist_pipeline/run") {
      setTimeout(() => {
        cb({ type: "run-start", data: {} });
        cb({ type: "intent-start", data: {} });
        cb({ type: "intent-progress", data: { chat_log_delta: { role: "assistant" } } });
        cb({ type: "intent-progress", data: { chat_log_delta: { content: "The desk lamp is on." } } });
        cb({
          type: "intent-end",
          data: { intent_output: { conversation_id: "c1", response: { speech: { plain: { speech: "The desk lamp is on." } } } } },
        });
        cb({ type: "run-end", data: {} });
      }, 5);
    }
    return () => {};
  };
  return hass;
}

describe("ohne Better Assist", () => {
  it("Chat-Karte blendet Better-Assist-Knöpfe aus und antwortet über die Pipeline", async () => {
    localStorage.clear();
    const hass = hassMitPipeline();
    const el = document.createElement("pebble-chat-card");
    el.setConfig({ type: "custom:pebble-chat-card" });
    document.body.appendChild(el);
    el.hass = hass;
    await warte(100);
    const $ = (id) => el.shadowRoot.getElementById(id);
    for (const id of ["admin", "tablog", "deep", "tabclaude"]) expect($(id).hidden, id).toBe(true);
    expect($("new").hidden).toBe(false);
    $("text").value = "Is the desk lamp on?";
    $("form").dispatchEvent(new Event("submit", { cancelable: true }));
    await warte(200);
    const text = el.shadowRoot.getElementById("main").textContent;
    expect(text).toContain("Is the desk lamp on?");
    expect(text).toContain("The desk lamp is on.");
    expect(text).not.toMatch(/unknown_command|Unknown command/i);
    el.remove();
  });

  it("Chat-Leiste zeichnet ohne Better Assist", async () => {
    const el = document.createElement("pebble-chat-bar");
    el.setConfig({ type: "custom:pebble-chat-bar" });
    document.body.appendChild(el);
    el.hass = hassMitPipeline();
    await warte();
    expect(el.shadowRoot.innerHTML).not.toMatch(/unknown_command|undefined/);
    el.remove();
  });

  it("Assistenten-Bereich zeigt Standardkarten und den Hinweis", async () => {
    localStorage.setItem(
      "pebble-plan:wall",
      JSON.stringify({
        updated: new Date().toISOString(),
        headline: "Old",
        cards: [{ id: "a", card: { type: "markdown" }, size: "M", priority: 1 }],
      }),
    );
    const el = document.createElement("pebble-assistant-section");
    el.setConfig({
      type: "custom:pebble-assistant-section",
      section_id: "wall",
      default_cards: [{ card: { type: "markdown", content: "x" }, size: 4 }],
    });
    document.body.appendChild(el);
    el.hass = fakeHass();
    await warte(100);
    expect(el.shadowRoot.querySelector(".meta")?.textContent).toBe("Assistant planning is not available");
    expect(el.shadowRoot.querySelectorAll(".raster .tk").length).toBe(1);
    expect(localStorage.getItem("pebble-plan:wall")).toBeNull();
    el.remove();
  });
});
