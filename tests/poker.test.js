import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { evaluateFiveCardHand, findBestHand, getFiveCardCombinations } from "../poker.js";

const FACES = { A: "ACE", K: "KING", Q: "QUEEN", J: "JACK" };

// Turn "10S AH" into card objects like the ones the API returns
function cards(text) {
  return text.split(" ").map((card) => {
    const value = card.slice(0, -1);
    return { value: FACES[value] ?? value, suit: card.slice(-1) };
  });
}

describe("evaluateFiveCardHand", () => {
  const hands = [
    ["Royal Flush", "10S JS QS KS AS"],
    ["Straight Flush", "5H 6H 7H 8H 9H"],
    ["Straight Flush", "AH 2H 3H 4H 5H"],
    ["Four of a Kind", "9H 9S 9D 9C 2H"],
    ["Full House", "9H 9S 9D 2C 2H"],
    ["Flush", "2D 5D 9D JD KD"],
    ["Straight", "5H 6S 7H 8D 9C"],
    ["Straight", "AH 2S 3H 4D 5C"],
    ["Straight", "10H JS QH KD AC"],
    ["Three of a Kind", "9H 9S 9D 2C 5H"],
    ["Two Pair", "9H 9S 3D 3C 2H"],
    ["One Pair", "9H 9S 3D 5C 2H"],
    ["High Card", "2H 5S 9D JC KH"],
    ["High Card", "QH KS AD 2C 3H"],
  ];

  for (const [name, text] of hands) {
    it(`${text} is a ${name}`, () => {
      assert.equal(evaluateFiveCardHand(cards(text)).name, name);
      assert.equal(evaluateFiveCardHand(cards(text).reverse()).name, name);
    });
  }

  it("matches the known number of each hand in a 52-card deck", () => {
    const values = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
    const deck = cards(values.flatMap((v) => ["S", "H", "D", "C"].map((s) => v + s)).join(" "));
    const totals = {};

    for (let a = 0; a < 48; a++)
      for (let b = a + 1; b < 49; b++)
        for (let c = b + 1; c < 50; c++)
          for (let d = c + 1; d < 51; d++)
            for (let e = d + 1; e < 52; e++) {
              const { name } = evaluateFiveCardHand([deck[a], deck[b], deck[c], deck[d], deck[e]]);
              totals[name] = (totals[name] || 0) + 1;
            }

    assert.deepEqual(totals, {
      "Royal Flush": 4,
      "Straight Flush": 36,
      "Four of a Kind": 624,
      "Full House": 3744,
      Flush: 5108,
      Straight: 10200,
      "Three of a Kind": 54912,
      "Two Pair": 123552,
      "One Pair": 1098240,
      "High Card": 1302540,
    });
  });
});

describe("Texas Hold'em best hand", () => {
  it("checks every 5-card combination", () => {
    assert.equal(getFiveCardCombinations(cards("2H 3H 4H 5H 6H")).length, 1);
    assert.equal(getFiveCardCombinations(cards("2H 3H 4H 5H 6H 7H")).length, 6);
    assert.equal(getFiveCardCombinations(cards("2H 3H 4H 5H 6H 7H 8H")).length, 21);
  });

  it("finds the strongest hand among seven cards", () => {
    assert.equal(findBestHand(cards("AS KS QS JS 10S AH AD")).name, "Royal Flush");
    assert.equal(findBestHand(cards("9H 9S 2D 2C 2H KD 5S")).name, "Full House");
  });
});
