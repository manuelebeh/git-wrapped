// What the landing shows while the 3D solids wait for the page to settle (Universe3D `defer`):
// soft, glossy orbs in the colours and places of the hero scene (scenes.ts, HERO), so the solids
// seem to come into focus rather than pop in. Pure CSS, server-rendered, no animation: it adds
// nothing to the main thread. Decorative, and hidden by Universe3D once the canvas is up.

const ORBS = [
  // [side, x %, y %, size, gradient]
  ["left", 3, 28, 20, "#ff4d9a,#7a4dff"],
  ["right", 2, 30, 20, "#3d6bff,#3ee0ff"],
  ["right", 6, 68, 9, "#d8ff6a,#1f9a55"],
  ["left", 4, 70, 10, "#ffffff,#8a93b8"],
  ["left", 22, 88, 12, "#ffb347,#ff4f6a"],
  ["right", 22, 88, 10, "#ff4db2,#7a4dff"],
] as const;

export function HeroPlaceholder() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {ORBS.map(([side, x, y, size, colors]) => (
        <span
          key={`${side}-${x}-${y}`}
          className="absolute rounded-full opacity-60 blur-[3px]"
          style={{
            [side]: `${x}%`,
            top: `${y}%`,
            width: `${size}vmin`,
            height: `${size}vmin`,
            background: `radial-gradient(circle at 32% 28%, #fff 0%, ${colors.split(",")[0]} 30%, ${colors.split(",")[1]} 78%, #05030f 100%)`,
          }}
        />
      ))}
    </div>
  );
}
