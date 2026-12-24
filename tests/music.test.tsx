// @vitest-environment jsdom
import { afterEach, beforeEach, test, expect, vi } from "vitest";
import {
  within,
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import Home from "../app/page";
import { tracks } from "../data/tracks";

beforeEach(() => {
  history.replaceState(null, "", "/");
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(
    async function (this: HTMLMediaElement) {
      Object.defineProperty(this, "paused", {
        configurable: true,
        value: false,
      });
      this.dispatchEvent(new Event("play"));
    },
  );
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    Object.defineProperty(this, "paused", { configurable: true, value: true });
    this.dispatchEvent(new Event("pause"));
  });
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function button(name: string) {
  return screen.getByRole("button", { name });
}

test.each(tracks)(
  "rave keeps $id, loads its cues and releases private audio on exit",
  async (track) => {
    Object.defineProperties(HTMLDialogElement.prototype, {
      showModal: {
        configurable: true,
        value: function (this: HTMLDialogElement) {
          this.open = true;
        },
      },
      close: {
        configurable: true,
        value: function (this: HTMLDialogElement) {
          this.open = false;
        },
      },
    });
    const revoke = vi.fn();
    class TestURL extends URL {
      static createObjectURL = () => "blob:concert";
      static revokeObjectURL = revoke;
    }
    vi.stubGlobal("URL", TestURL);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    const { container } = render(<Home />);
    const media = container.querySelector("audio")!;
    fireEvent.click(screen.getByRole("link", { name: "Play " + track.title }));
    media.currentTime = 23;
    fireEvent.click(button("Enter rave"));
    expect(media.getAttribute("src")).toBe(track.audio);
    expect(fetch).toHaveBeenCalledWith(
      `/audio/${track.id}.cues`,
      expect.anything(),
    );
    expect(media.currentTime).toBe(23);
    expect(media.play).toHaveBeenCalledTimes(1);
    const dialog = screen.getByRole("dialog");
    const file = new File(["data"], "My song.mp3", { type: "audio/mpeg" });
    fireEvent.change(dialog.querySelector("input[type=file]")!, {
      target: { files: [file] },
    });
    expect(within(dialog).getByText("My song")).toBeTruthy();
    expect(media.getAttribute("src")).toBe("blob:concert");
    expect(location.hash).toBe("");
    fireEvent.click(button("Leave rave"));
    expect(revoke).toHaveBeenCalledWith("blob:concert");
    expect(media.hasAttribute("src")).toBe(false);
    expect(screen.queryByRole("dialog")).toBeNull();
  },
);

test("the wordmark stands alone in the header", () => {
  render(<Home />);
  const logos = screen.getByRole("banner").querySelectorAll("img");
  expect(logos).toHaveLength(1);
  expect(logos[0].getAttribute("src")).toBe("/images/wordmark.webp");
  expect(
    screen.getByRole("contentinfo").querySelector("img")?.getAttribute("src"),
  ).toBe("/images/footer-ram.webp");
});

test.each(tracks)("direct link and timeline for $id", (track) => {
  history.replaceState(null, "", "#" + track.id);
  const { container } = render(<Home />);
  const media = container.querySelector("audio")!;
  expect(media.getAttribute("src")).toBe(track.audio);
  expect(media.play).not.toHaveBeenCalled();
  Object.defineProperties(media, {
    duration: { value: track.seconds },
    readyState: { value: 4 },
    seekable: {
      value: { length: 1, start: () => 0, end: () => track.seconds },
    },
  });
  fireEvent.loadedMetadata(media);
  const slider = screen.getByRole("slider");
  const timeline = slider.parentElement!;
  timeline.setPointerCapture = vi.fn();
  vi.spyOn(timeline, "getBoundingClientRect").mockReturnValue(
    new DOMRect(10, 0, 400, 40),
  );
  const pointer = { pointerId: 3, isPrimary: true, button: 0, clientX: 210 };
  fireEvent.pointerDown(timeline, pointer);
  fireEvent.pointerUp(timeline, pointer);
  expect(media.currentTime).toBeCloseTo(track.seconds / 2);
  expect(document.activeElement).not.toBe(slider);
  fireEvent.pointerDown(timeline, pointer);
  fireEvent.pointerMove(timeline, { ...pointer, clientX: 310 });
  fireEvent.pointerUp(timeline, { ...pointer, clientX: 310 });
  expect(media.currentTime).toBeCloseTo(0.75 * track.seconds);
  fireEvent.change(slider, { target: { value: 40 } });
  expect(media.currentTime).toBe(40);
  expect(media.paused).toBe(true);
  fireEvent.click(button("Play"));
  expect(media.paused).toBe(false);
  fireEvent.click(
    within(screen.getByRole("region", { name: "Audio player" })).getByRole(
      "button",
      { name: "Pause" },
    ),
  );
  expect(media.paused).toBe(true);
  fireEvent.click(button("Close player"));
  expect(location.hash).toBe("");
  expect(screen.queryByRole("slider")).toBeNull();
});

test("Play all follows the release order and stops after the final recording", () => {
  const { container } = render(<Home />);
  const media = container.querySelector("audio")!;
  fireEvent.click(button("Play all"));
  for (const track of tracks) {
    expect(location.hash).toBe("#" + track.id);
    expect(media.getAttribute("src")).toBe(track.audio);
    fireEvent.ended(media);
  }
  expect(media.play).toHaveBeenCalledTimes(tracks.length);
  expect(button("Play")).toBeTruthy();
});

function mockShowModal() {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = true;
    },
  });
}

test("the footer and About dialog link to the label in a new tab", () => {
  mockShowModal();
  render(<Home />);
  fireEvent.click(button("About"));
  for (const role of ["contentinfo", "dialog"]) {
    const link = within(screen.getByRole(role)).getByRole("link", {
      name: "Vellmont Music",
    });
    expect(link.getAttribute("href")).toBe("https://vellmontmusic.com");
    expect(link.getAttribute("target")).toBe("_blank");
  }
});

test("the lyrics view displays the supplied lyrics without production notes", () => {
  mockShowModal();
  render(<Home />);
  fireEvent.click(button("Lyrics for " + tracks[1].title));
  const lyrics = screen.getByRole("dialog").textContent;
  expect(lyrics).toContain(tracks[1].lyrics);
  expect(lyrics).not.toContain("[");
});

function checkSlide(i: number) {
  const track = tracks[i];
  const region = screen.getByRole("region", { name: "Featured singles" });
  expect(within(region).getByRole("heading").getAttribute("aria-label")).toBe(
    track.title,
  );
  expect(
    region.querySelector('.portrait [data-active="true"]')?.getAttribute("src"),
  ).toBe(track.background);
  expect(
    region.querySelector('.headline[data-active="true"]')?.getAttribute("src"),
  ).toBe(track.headline);
  expect(button("Show " + track.title).getAttribute("aria-pressed")).toBe(
    "true",
  );
}

test("rotates all banners and loops, with an independent pause control", () => {
  vi.useFakeTimers();
  render(<Home />);
  checkSlide(0);
  for (let i = 1; i <= tracks.length; i++) {
    act(() => vi.advanceTimersByTime(7000));
    checkSlide(i % tracks.length);
  }
  fireEvent.click(button("Pause slide rotation"));
  act(() => vi.advanceTimersByTime(15000));
  checkSlide(0);
  fireEvent.click(button("Start slide rotation"));
  act(() => vi.advanceTimersByTime(7000));
  checkSlide(1);
});

test("switching banners does not interrupt the selected audio and buttons target the visible song", () => {
  const { container } = render(<Home />);
  const hero = screen.getByRole("region", { name: "Featured singles" });
  fireEvent.click(button("Show " + tracks[1].title));
  fireEvent.click(within(hero).getByRole("button", { name: "Play single" }));
  const media = container.querySelector("audio")!;
  expect(media.getAttribute("src")).toBe(tracks[1].audio);
  expect(media.paused).toBe(false);
  fireEvent.keyDown(hero, { key: "ArrowRight" });
  checkSlide(2);
  expect(media.getAttribute("src")).toBe(tracks[1].audio);
  expect(media.paused).toBe(false);
  mockShowModal();
  fireEvent.click(within(hero).getByRole("button", { name: "Lyrics" }));
  expect(screen.getByRole("dialog").textContent).toContain(tracks[2].lyrics);
});

test("reduced motion stops auto-rotation and touch swipes still wrap in both directions", () => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  render(<Home />);
  act(() => vi.advanceTimersByTime(10000));
  checkSlide(0);
  const hero = screen.getByRole("region", { name: "Featured singles" });
  const swipe = (from: number, to: number) => {
    fireEvent.touchStart(hero, { touches: [{ clientX: from, clientY: 40 }] });
    fireEvent.touchEnd(hero, {
      changedTouches: [{ clientX: to, clientY: 44 }],
    });
  };
  swipe(30, 180);
  checkSlide(tracks.length - 1);
  swipe(180, 30);
  checkSlide(0);
});
