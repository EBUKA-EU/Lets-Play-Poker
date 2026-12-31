/**
 * poker.js — Poker hand evaluation
 *
 * Pure functions with no DOM, network or Vue dependencies,
 * so they can be tested with Node.
 */

const CARD_VALUES = {
  ACE: 14,
  KING: 13,
  QUEEN: 12,
  JACK: 11,
};

const HAND_RANKINGS = {
  "Royal Flush": 10,
  "Straight Flush": 9,
  "Four of a Kind": 8,
  "Full House": 7,
  Flush: 6,
  Straight: 5,
  "Three of a Kind": 4,
  "Two Pair": 3,
  "One Pair": 2,
  "High Card": 1,
};

/**
 * Evaluates a 5-card poker hand and returns its name and rank.
 *
 * @param {Object[]} cards - Array of exactly 5 card objects from the API.
 * @returns {{ name: string, rank: number }} The hand name and its numeric rank.
 */
export function evaluateFiveCardHand(cards) {
  const values = cards
    .map((card) => CARD_VALUES[card.value] ?? Number(card.value))
    .sort((a, b) => a - b);

  const counts = {};
  values.forEach((value) => (counts[value] = (counts[value] || 0) + 1));
  const [most, second] = Object.values(counts).sort((a, b) => b - a);

  const isFlush = cards.every((card) => card.suit === cards[0].suit);

  // An Ace also counts as 1, so A-2-3-4-5 is a straight
  const isAceLowStraight = values.join() === "2,3,4,5,14";
  const isStraight =
    isAceLowStraight ||
    values.every((value, index) => index === 0 || value === values[index - 1] + 1);

  let name = "High Card";

  // values are sorted, so only 10-J-Q-K-A is a straight starting at 10
  if (isStraight && isFlush && values[0] === 10) name = "Royal Flush";
  else if (isStraight && isFlush) name = "Straight Flush";
  else if (most === 4) name = "Four of a Kind";
  else if (most === 3 && second === 2) name = "Full House";
  else if (isFlush) name = "Flush";
  else if (isStraight) name = "Straight";
  else if (most === 3) name = "Three of a Kind";
  else if (most === 2 && second === 2) name = "Two Pair";
  else if (most === 2) name = "One Pair";

  return { name, rank: HAND_RANKINGS[name] };
}

/**
 * Generates all unique 5-card combinations from a given set of cards.
 *
 * @param {Object[]} cards - Array of card objects (typically 5–7 cards).
 * @returns {Object[][]} Array of 5-card combination arrays.
 */
export function getFiveCardCombinations(cards) {
  const combos = [];
  const cardsLength = cards.length;

  for (let i = 0; i < cardsLength; i++) {
    for (let j = i + 1; j < cardsLength; j++) {
      for (let k = j + 1; k < cardsLength; k++) {
        for (let l = k + 1; l < cardsLength; l++) {
          for (let m = l + 1; m < cardsLength; m++) {
            combos.push([cards[i], cards[j], cards[k], cards[l], cards[m]]);
          }
        }
      }
    }
  }
  return combos;
}

/**
 * Finds the best 5-card hand that can be made from 5 or more cards.
 *
 * @param {Object[]} cards - Hole cards plus the revealed community cards.
 * @returns {{ name: string, rank: number }} The highest-ranked hand.
 */
export function findBestHand(cards) {
  return getFiveCardCombinations(cards)
    .map(evaluateFiveCardHand)
    .reduce((best, hand) => (hand.rank > best.rank ? hand : best));
}
