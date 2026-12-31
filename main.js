/**
 * main.js — Let's Play Poker
 *
 * Vue 3 application (loaded via ESM CDN) implementing:
 *   - 5-Card Draw Poker with card replacement
 *   - Texas Hold'em with staged community card reveal
 *
 * Hand evaluation lives in poker.js and API calls in deck.js.
 */
import { createApp } from "https://unpkg.com/vue@3.5.48/dist/vue.esm-browser.prod.js";
import { drawCards, shuffleNewDeck } from "./deck.js";
import { evaluateFiveCardHand, findBestHand } from "./poker.js";

const MAX_SWAPS = 2;
const API_ERROR = "Couldn't get cards from the Deck of Cards API. Please try again.";

createApp({
  data() {
    return {
      deckId: null,
      hand: [],
      swapsLeft: 0,
      loading: false,
      error: null,
      handResult: "",
      gameMode: "basic",
      texasHole: [],
      texasCommunity: [],
      // Texas Hold'em phase tracker: idle → preflop → flop → turn → done
      phase: "idle",
      texasButtonText: "Deal Hand",
      texasInstruction: "Click 'Deal Hand' to begin",
      texasBestHand: "Waiting for more cards...",
    };
  },
  computed: {
    selectedCount() {
      return this.hand.filter((card) => card.selected).length;
    },
    buttonText() {
      return this.selectedCount > 0 ? "Replace Selected Cards" : "Draw New Hand";
    },
    instructionText() {
      if (!this.hand.length) {
        return `No cards drawn yet. Click "Draw New Hand" to get started`;
      }
      return this.swapsLeft > 0
        ? `Click on cards to flip and mark for replacement. Swaps left: ${this.swapsLeft}`
        : "You've reached the max swaps. Draw a new hand";
    },
  },
  methods: {
    /**
     * Runs a game action with shared loading and error handling.
     * Ignores the call if another action is still waiting for the API,
     * so double-clicking can't draw cards twice.
     *
     * @param {() => Promise<void>} action - The action to run.
     */
    async run(action) {
      if (this.loading) return;
      this.loading = true;
      this.error = null;

      try {
        await action();
      } catch (error) {
        console.error(error);
        this.error = API_ERROR;
      } finally {
        this.loading = false;
      }
    },

    /**
     * Replaces the selected cards, or draws a new hand from a freshly
     * shuffled deck when no cards are selected.
     */
    drawHand() {
      return this.run(async () => {
        if (this.selectedCount > 0) {
          const replacements = await drawCards(this.deckId, this.selectedCount);
          this.hand = this.hand.map((card) =>
            card.selected ? { ...replacements.shift(), selected: false } : card,
          );
          this.swapsLeft--;
        } else {
          const deckId = await shuffleNewDeck();
          const cards = await drawCards(deckId, 5);
          this.deckId = deckId;
          this.hand = cards.map((card) => ({ ...card, selected: false }));
          this.swapsLeft = MAX_SWAPS;
        }

        this.handResult = evaluateFiveCardHand(this.hand).name;
      });
    },

    /**
     * Toggles the selected state of a card at the given index.
     * Selected cards are shown face-down and queued for replacement.
     *
     * @param {number} index - Index of the card in the hand array.
     */
    toggleCard(index) {
      if (this.loading || this.swapsLeft === 0) return;
      this.hand[index].selected = !this.hand[index].selected;
    },

    /**
     * Switches between 'basic' (5-Card Draw) and 'texas' (Texas Hold'em) modes.
     * Both modes start fresh because they share one deck ID.
     *
     * @param {string} mode - Either 'basic' or 'texas'.
     */
    switchMode(mode) {
      if (this.loading || mode === this.gameMode) return;
      this.gameMode = mode;
      this.error = null;
      this.deckId = null;
      this.resetBasic();
      this.resetTexas();
    },

    /** Clears the 5-Card Draw hand. */
    resetBasic() {
      this.hand = [];
      this.swapsLeft = 0;
      this.handResult = "";
    },

    /**
     * Resets all Texas Hold'em state to its initial idle condition,
     * clearing hole cards, community cards, and the phase tracker.
     */
    resetTexas() {
      this.texasHole = [];
      this.texasCommunity = [];
      this.phase = "idle";
      this.texasButtonText = "Deal Hand";
      this.texasInstruction = "Click 'Deal Hand' to begin";
      this.texasBestHand = "Waiting for more cards...";
    },

    /**
     * Advances the Texas Hold'em game through its phases in sequence:
     * idle → preflop (deal hole cards) → flop → turn → done (river).
     *
     * Every round starts with a freshly shuffled deck.
     */
    texasAction() {
      return this.run(async () => {
        if (this.phase === "idle") {
          const deckId = await shuffleNewDeck();
          this.texasHole = await drawCards(deckId, 2);
          this.deckId = deckId;
          this.phase = "preflop";
          this.texasButtonText = "Deal Flop";
          this.texasInstruction = "Your Hand";
        } else if (this.phase === "preflop") {
          await this.drawCommunity(3);
          this.phase = "flop";
          this.texasButtonText = "Deal Turn";
        } else if (this.phase === "flop") {
          await this.drawCommunity(1);
          this.phase = "turn";
          this.texasButtonText = "Deal River";
        } else if (this.phase === "turn") {
          await this.drawCommunity(1);
          this.phase = "done";
          this.texasButtonText = "Reset Game";
        } else {
          this.resetTexas();
        }
      });
    },

    /**
     * Draws community cards and updates the best hand they make
     * together with the player's hole cards.
     *
     * @param {number} count - Number of community cards to draw.
     */
    async drawCommunity(count) {
      this.texasCommunity.push(...(await drawCards(this.deckId, count)));
      this.texasBestHand = findBestHand([
        ...this.texasHole,
        ...this.texasCommunity,
      ]).name;
    },
  },
}).mount("#app");
