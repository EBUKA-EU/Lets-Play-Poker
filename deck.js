/**
 * deck.js — Deck of Cards API client
 *
 * External API: https://deckofcardsapi.com/
 */

const API_URL = "https://deckofcardsapi.com/api/deck";

/**
 * Sends a request and throws if the API reports a problem. The API can return
 * fewer cards than requested with "success: false", so both are checked.
 */
async function request(path) {
  const response = await fetch(`${API_URL}/${path}`);
  if (!response.ok) {
    throw new Error(`Deck of Cards API returned status ${response.status}`);
  }

  const data = await response.json();
  if (!data.success) {
    throw new Error(data.error || "Deck of Cards API request failed");
  }
  return data;
}

/** Creates a new shuffled 52-card deck and returns its ID. */
export async function shuffleNewDeck() {
  const data = await request("new/shuffle/?deck_count=1");
  return data.deck_id;
}

/** Draws cards from a deck and returns them. */
export async function drawCards(deckId, count) {
  const data = await request(`${deckId}/draw/?count=${count}`);
  return data.cards;
}
