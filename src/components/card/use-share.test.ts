import { afterEach, describe, expect, it, vi } from "vitest";
import { canUseNativeShare, fetchShareFile } from "./use-share";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("canUseNativeShare", () => {
  it("returns false when navigator.share is absent and true when it is a function", () => {
    vi.stubGlobal("navigator", {});
    expect(canUseNativeShare()).toBe(false);

    vi.stubGlobal("navigator", { share: vi.fn() });
    expect(canUseNativeShare()).toBe(true);
  });
});

describe("fetchShareFile", () => {
  it("returns a File when the response succeeds and navigator.canShare allows files", async () => {
    const canShare = vi.fn(() => true);
    vi.stubGlobal("navigator", { canShare });
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: { "content-type": "image/png" },
          }),
      ),
    );

    const file = await fetchShareFile("/api/og/card.png", "card.png");
    expect(file).toBeInstanceOf(File);
    expect(file?.name).toBe("card.png");
    expect(file?.type).toBe("image/png");
    expect(canShare).toHaveBeenCalledWith({ files: [file] });
  });

  it("returns null when the response fails, files cannot be shared, or fetch rejects", async () => {
    vi.stubGlobal("navigator", { canShare: () => false });
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(new Uint8Array([1]), {
            status: 200,
            headers: { "content-type": "image/png" },
          }),
      ),
    );
    expect(await fetchShareFile("/api/og/card.png", "card.png")).toBeNull();

    vi.stubGlobal("navigator", { canShare: () => true });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("nope", { status: 404 })),
    );
    expect(await fetchShareFile("/api/og/card.png", "card.png")).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );
    expect(await fetchShareFile("/api/og/card.png", "card.png")).toBeNull();
  });
});
