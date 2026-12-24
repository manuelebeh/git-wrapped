// Navigation state of the story (US-03): pure, so it is unit tested without a browser.

export interface StoryState {
  index: number;
  total: number;
  /** Paused by the user (pause button or Space). */
  paused: boolean;
  /** A finger or the mouse is held down on the story. */
  holding: boolean;
  /** The tab is hidden. */
  hidden: boolean;
  /** The last slide has played to its end. */
  finished: boolean;
}

export type StoryAction =
  | { type: "next" }
  | { type: "previous" }
  | { type: "go"; index: number }
  /** The current slide's reading time is over. */
  | { type: "ended" }
  | { type: "toggle-pause" }
  | { type: "pause" }
  | { type: "hold"; holding: boolean }
  | { type: "visibility"; hidden: boolean };

export function initialStoryState(total: number): StoryState {
  return {
    index: 0,
    total,
    paused: false,
    holding: false,
    hidden: false,
    finished: false,
  };
}

function goTo(state: StoryState, index: number): StoryState {
  const clamped = Math.min(Math.max(index, 0), state.total - 1);
  if (clamped === state.index) return state;
  // Moving resumes the story, like tapping through stories: a paused count would stay at 0.
  return { ...state, index: clamped, finished: false, paused: false };
}

export function storyReducer(
  state: StoryState,
  action: StoryAction,
): StoryState {
  switch (action.type) {
    case "next":
      if (state.index >= state.total - 1) {
        return state.finished ? state : { ...state, finished: true };
      }
      return goTo(state, state.index + 1);
    case "previous":
      return goTo(state, state.index - 1);
    case "go":
      return goTo(state, action.index);
    case "ended":
      if (state.index < state.total - 1) return goTo(state, state.index + 1);
      return state.finished ? state : { ...state, finished: true };
    case "pause":
      return state.paused ? state : { ...state, paused: true };
    case "toggle-pause":
      return { ...state, paused: !state.paused };
    case "hold":
      return state.holding === action.holding
        ? state
        : { ...state, holding: action.holding };
    case "visibility":
      return state.hidden === action.hidden
        ? state
        : { ...state, hidden: action.hidden };
  }
}

/** The current slide's timer runs: not paused, not held, tab visible, not at the end. */
export function isPlaying(state: StoryState): boolean {
  return !state.paused && !state.holding && !state.hidden && !state.finished;
}
