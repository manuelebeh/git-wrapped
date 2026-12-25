import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadAvatar, MAX_AVATAR_BYTES } from "./avatar";

const VALID_URL = "https://avatars.githubusercontent.com/u/1?v=4";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("downloadAvatar", () => {
  it("downloads allowed raster images, strips content-type parameters, and disables redirects", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(new Uint8Array([137, 80, 78, 71]), {
          status: 200,
          headers: { "content-type": "image/PNG; charset=utf-8" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const dataUrl = await downloadAvatar(VALID_URL);
    expect(dataUrl).toBe(
      `data:image/png;base64,${Buffer.from([137, 80, 78, 71]).toString("base64")}`,
    );
    const [requested, init] = fetchMock.mock.calls[0] as unknown as [
      URL,
      RequestInit,
    ];
    expect(requested.searchParams.get("s")).toBe("460");
    expect(init.redirect).toBe("error");
  });

  it("rejects non-HTTPS URLs and non-GitHub hosts without fetching", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      downloadAvatar("http://avatars.githubusercontent.com/u/1"),
    ).resolves.toBeNull();
    await expect(
      downloadAvatar("https://example.com/avatar.png"),
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects image/svg+xml and non-image MIME types", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response("<svg></svg>", {
            status: 200,
            headers: { "content-type": "image/svg+xml; charset=utf-8" },
          }),
      ),
    );
    await expect(downloadAvatar(VALID_URL)).resolves.toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response("nope", {
            status: 200,
            headers: { "content-type": "text/plain" },
          }),
      ),
    );
    await expect(downloadAvatar(VALID_URL)).resolves.toBeNull();
  });

  it("rejects responses exceeding MAX_AVATAR_BYTES by header or streamed body", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: {
              "content-type": "image/jpeg",
              "content-length": String(MAX_AVATAR_BYTES + 1),
            },
          }),
      ),
    );
    await expect(downloadAvatar(VALID_URL)).resolves.toBeNull();

    const chunk = new Uint8Array(MAX_AVATAR_BYTES / 2 + 1);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(chunk);
        controller.enqueue(chunk);
        controller.close();
      },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(stream, {
            status: 200,
            headers: { "content-type": "image/png" },
          }),
      ),
    );
    await expect(downloadAvatar(VALID_URL)).resolves.toBeNull();
  });
});
