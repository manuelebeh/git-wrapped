import { describe, expect, it } from "vitest";
import { initialStoryState, isPlaying, storyReducer } from "./story-state";

const start = initialStoryState(3);

describe("storyReducer", () => {
  it("moves forward and back, within the slides", () => {
    const second = storyReducer(start, { type: "next" });
    expect(second.index).toBe(1);
    expect(storyReducer(second, { type: "previous" }).index).toBe(0);
    expect(storyReducer(start, { type: "previous" })).toBe(start);
    const last = storyReducer(start, { type: "go", index: 2 });
    expect(storyReducer(last, { type: "next" })).toMatchObject({
      index: 2,
      finished: true,
    });
    expect(storyReducer(start, { type: "go", index: 9 }).index).toBe(2);
  });

  it("goes to the next slide when the reading time is over", () => {
    expect(storyReducer(start, { type: "ended" }).index).toBe(1);
  });

  it("stops on the last slide when its time is over, and plays again after going back", () => {
    const last = storyReducer(start, { type: "go", index: 2 });
    const finished = storyReducer(last, { type: "ended" });
    expect(finished).toMatchObject({ index: 2, finished: true });
    expect(isPlaying(finished)).toBe(false);
    const back = storyReducer(finished, { type: "previous" });
    expect(back).toMatchObject({ index: 1, finished: false });
    expect(isPlaying(back)).toBe(true);
  });

  it("pauses with the pause control, a hold or a hidden tab, and keeps the slide", () => {
    expect(isPlaying(start)).toBe(true);
    const paused = storyReducer(start, { type: "toggle-pause" });
    expect(isPlaying(paused)).toBe(false);
    expect(isPlaying(storyReducer(paused, { type: "toggle-pause" }))).toBe(
      true,
    );

    const held = storyReducer(start, { type: "hold", holding: true });
    expect(isPlaying(held)).toBe(false);
    expect(
      isPlaying(storyReducer(held, { type: "hold", holding: false })),
    ).toBe(true);

    const hidden = storyReducer(start, { type: "visibility", hidden: true });
    expect(isPlaying(hidden)).toBe(false);
    expect(hidden.index).toBe(0);
  });

  it("resumes when moving to another slide, and stays paused otherwise", () => {
    const paused = storyReducer(start, { type: "toggle-pause" });
    expect(isPlaying(storyReducer(paused, { type: "next" }))).toBe(true);
    expect(storyReducer(paused, { type: "previous" })).toBe(paused);
  });

  it("returns the same state when nothing changes, so React skips the render", () => {
    expect(storyReducer(start, { type: "hold", holding: false })).toBe(start);
    expect(storyReducer(start, { type: "visibility", hidden: false })).toBe(
      start,
    );
    expect(storyReducer(start, { type: "go", index: 0 })).toBe(start);
  });
});

describe("pause", () => {
  it("pauses, and stays paused when asked again", () => {
    const paused = storyReducer(initialStoryState(3), { type: "pause" });
    expect(paused.paused).toBe(true);
    expect(storyReducer(paused, { type: "pause" })).toBe(paused);
  });
});
