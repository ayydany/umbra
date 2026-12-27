import "@testing-library/jest-dom/vitest";

// jsdom has no AnimationEvent, and without one React listens for the old
// `webkitAnimationEnd` instead.
if (typeof window !== "undefined") {
  window.AnimationEvent ??=
    class extends Event {} as unknown as typeof AnimationEvent;
}
