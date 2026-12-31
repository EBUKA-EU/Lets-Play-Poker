import { afterEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { drawCards, shuffleNewDeck } from "../deck.js";

// Replace fetch so the tests don't need the network
function mockResponse(body, status = 200) {
  return mock.method(globalThis, "fetch", async () => Response.json(body, { status }));
}

describe("Deck of Cards API client", () => {
  afterEach(() => mock.restoreAll());

  it("returns the ID of a new shuffled deck", async () => {
    const fetch = mockResponse({ success: true, deck_id: "abc" });
    assert.equal(await shuffleNewDeck(), "abc");
    assert.match(fetch.mock.calls[0].arguments[0], /\/new\/shuffle\/\?deck_count=1$/);
  });

  it("draws cards from the given deck", async () => {
    const cards = [{ code: "AS" }, { code: "KS" }];
    const fetch = mockResponse({ success: true, cards });
    assert.deepEqual(await drawCards("abc", 2), cards);
    assert.match(fetch.mock.calls[0].arguments[0], /\/abc\/draw\/\?count=2$/);
  });

  it("throws when the deck runs out of cards", async () => {
    mockResponse({ success: false, cards: [{ code: "AS" }], error: "Not enough cards remaining" });
    await assert.rejects(drawCards("abc", 3), /Not enough cards remaining/);
  });

  it("throws when the API returns an error status", async () => {
    mockResponse({}, 500);
    await assert.rejects(shuffleNewDeck(), /status 500/);
  });
});
