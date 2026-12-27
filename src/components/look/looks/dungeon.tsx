import type { CSSProperties } from "react";

import { useCue } from "../cues";

/*
 * The stonework is only shadow: joints, and stones darker than their
 * neighbours. The colour is light falling on the layers beneath it, so when
 * the torch or the ward brightens, it does so stone by stone.
 */

type Point = readonly [number, number];

/** Rounded, so that every browser and the pre-built page agree on it. */
const round = (n: number) => Math.round(n * 10) / 10;
const line = (points: readonly Point[]) =>
  `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}`;

/** How dark one stone is next to another: 0 to 1, always the same for `n`. */
const grain = (n: number) => ((n * 7 + ((n * n) % 11)) % 10) / 9;

/** Courses of the wall, as heights and stone widths: 48 across, 40 down. */
const COURSES = [
  [7, [13, 8, 15, 12]],
  [5, [9, 16, 11, 12]],
  [8, [16, 10, 9, 13]],
  [6, [8, 14, 17, 9]],
  [7.5, [12, 11, 9, 16]],
  [6.5, [10, 15, 12, 11]],
] as const;

/** One stone of the wall: worn corners, light on its top, perhaps a crack. */
function stone(x: number, y: number, width: number, height: number, n: number) {
  const [a, b, c] = [grain(n + 3) * 1.2, grain(n + 5), grain(n + 8) * 0.9];
  const outline = line([
    [x + a, y],
    [x + width - b, y],
    [x + width, y + b],
    [x + width, y + height - c],
    [x + width - c, y + height],
    [x + b, y + height],
    [x, y + height - a],
    [x, y + a],
  ]);
  const lean = n % 2 ? 1 : -1;
  const crack = line([
    [x + width * (0.5 - lean * 0.2), y + height],
    [x + width * (0.5 - lean * 0.1), y + height * 0.7],
    [x + width * (0.5 - lean * 0.13), y + height * 0.5],
    [x + width * 0.5, y + height * (0.1 + grain(n) * 0.3)],
  ]);
  return (
    `<path fill-opacity="${round(grain(n) * 0.4)}" d="${outline}Z"/>` +
    `<path stroke="#fff" stroke-opacity=".1" stroke-width=".25" d="M${round(x + a + 0.5)} ${round(y + 0.4)}h${round(width * (0.4 + b * 0.4))}"/>` +
    (n === 11 ? `<path fill="none" stroke-width=".15" d="${crack}"/>` : "")
  );
}

/** The wall as a tile. An image, as it has to repeat however wide it gets. */
function wall() {
  let y = 0;
  const stones = COURSES.map(([height, widths], row) => {
    let x = (row * 5) % 9;
    const course = widths.map((width, i) => {
      const n = row * 4 + i;
      // The stone over the tile's edge is drawn at both ends.
      const drawn =
        stone(x, y, width, height, n) +
        (x + width > 48 ? stone(x - 48, y, width, height, n) : "");
      x += width;
      return drawn;
    });
    y += height;
    return course.join("");
  }).join("");
  return `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 40"><g stroke="#000" stroke-opacity=".5" stroke-width=".4">${stones}</g></svg>`,
  )}")`;
}
const WALL = wall();

/** Where the vault recedes to, in the arch's own units: it is 100 wide. */
const VANISH: Point = [50, 22];
const FLOOR = 105;
const FAR = 0.5;

/** Moves a point away from the viewer, into the vault. */
const recede = ([x, y]: Point, scale: number): Point => [
  VANISH[0] + (x - VANISH[0]) * scale,
  VANISH[1] + (y - VANISH[1]) * scale,
];

/** Up one side of the arch, over and down the other, a stone at a time. */
function profile(radius: number): Point[] {
  const sides = [105, 94, 83, 72, 61];
  return [
    ...sides.map((y): Point => [50 - radius, y]),
    ...Array.from({ length: 18 }, (_, i): Point => {
      const angle = (i / 17) * Math.PI;
      return [50 - Math.cos(angle) * radius, 50 - Math.sin(angle) * radius];
    }),
    ...sides.toReversed().map((y): Point => [50 + radius, y]),
  ];
}
const INNER = profile(42);
const OUTER = profile(50);

/** Bands of stone from the arch's face back to the far wall, two ribs deep. */
const BANDS = [
  { from: 1, to: 0.8, shade: 0.5, rows: 2 },
  { from: 0.8, to: 0.735, shade: 0.06, rows: 1 },
  { from: 0.735, to: 0.71, shade: 0.8, rows: 1 },
  { from: 0.71, to: 0.605, shade: 0.62, rows: 2 },
  { from: 0.605, to: 0.555, shade: 0.2, rows: 1 },
  { from: 0.555, to: 0.535, shade: 0.86, rows: 1 },
  { from: 0.535, to: FAR, shade: 0.74, rows: 1 },
];

/** Stones that share a shade share a path. */
function vault() {
  const shades = new Map<number, string>();
  const add = (shade: number, ...points: Point[]) => {
    const key = Math.round(Math.max(0, Math.min(shade, 0.9)) * 20) / 20;
    shades.set(key, `${shades.get(key) ?? ""}${line(points)}Z`);
  };
  INNER.forEach((a, i) => {
    const [b, c, d] = [INNER[i + 1], OUTER[i + 1], OUTER[i]];
    if (!b || !c || !d) return;
    add(grain(i * 3) * 0.25, a, b, c, d);
    // The torch hangs to the left, so it is the right side that it reaches.
    const turned = 0.14 - (i / INNER.length) * 0.32;
    BANDS.forEach(({ from, to, shade, rows }, band) => {
      for (let row = 0; row < rows; row++) {
        const near = from + ((to - from) * row) / rows;
        const far = from + ((to - from) * (row + 1)) / rows;
        add(
          shade + turned + grain(i * 5 + row * 3 + band) * 0.14,
          recede(a, near),
          recede(b, near),
          recede(b, far),
          recede(a, far),
        );
      }
    });
  });
  return [...shades];
}
const VAULT = vault();

/** Courses on the far wall, cut off where the vault meets it. */
const FAR_WALL = Array.from({ length: 9 }, (_, i) => {
  const y = 17 + i * 9;
  const half = y < 50 ? Math.sqrt(42 ** 2 - (50 - y) ** 2) : 42;
  const joints = [-34, -17, 0, 17, 34]
    .map((x) => x + (i % 2) * 8)
    .filter((x) => Math.abs(x) < half - 3)
    .map((x) => {
      const bottom = Math.min(y + 9, FLOOR);
      return line([recede([50 + x, y], FAR), recede([50 + x, bottom], FAR)]);
    });
  return (
    line([recede([50 - half, y], FAR), recede([50 + half, y], FAR)]) +
    joints.join("")
  );
}).join("");

/** Flagstones, from the far wall to well behind the viewer. */
const FLAGS = [0.5, 0.57, 0.66, 0.78, 0.93, 1.12, 1.4, 1.8, 2.4, 3.2]
  .map((near, i, rows) => {
    const half = near <= 1 ? 42 : 160;
    const across = line([
      recede([50 - half, FLOOR], near),
      recede([50 + half, FLOOR], near),
    ]);
    const next = rows[i + 1];
    if (!next) return across;
    return (
      across +
      Array.from({ length: 19 }, (_, j) => (j - 9) * 17 + (i % 2) * 8)
        .filter((x) => Math.abs(x) < half)
        .map((x) =>
          line([recede([50 + x, FLOOR], near), recede([50 + x, FLOOR], next)]),
        )
        .join("")
    );
  })
  .join("");

/** The ward's marks: plain shapes, like the phases of something. */
const MARKS = [
  "M-3 0A3 3 0 0 0 3 0A3 3 0 0 0-3 0",
  "M-3 0H3M-3 3H3",
  "M0-4L3 2H-3Z",
  "M-3 0A3 3 0 0 0 3 0",
  "M0-4V4",
  "M0-4L3 0L0 4L-3 0Z",
  "M-3 1A3 3 0 0 1 3 1M0 3V4",
];
const RING = Array.from({ length: 21 }, (_, i) => i).filter(
  // Worn away in places.
  (i) => i !== 4 && i !== 12 && i !== 13,
);

/** A seven-pointed star, drawn in one line. */
const STAR = `${line(
  Array.from({ length: 7 }, (_, i): Point => {
    const angle = ((i * 3) / 7) * 2 * Math.PI - Math.PI / 2;
    return [Math.cos(angle) * 29, Math.sin(angle) * 29];
  }),
)}Z`;

/** Dust: how far across and down, its size, seconds adrift, and its start. */
const DUST = [
  [6, 12, 2, 31, 4],
  [11, 44, 3, 43, 17],
  [15, 24, 2, 37, 29],
  [19, 62, 2, 47, 8],
  [23, 14, 3, 41, 35],
  [28, 40, 2, 34, 12],
  [34, 22, 2, 53, 26],
  [41, 9, 2, 39, 2],
  [47, 34, 3, 49, 40],
  [58, 16, 2, 45, 21],
  [3, 70, 2, 36, 15],
  [88, 26, 2, 51, 33],
];

/** A vaulted chamber by torchlight, with an old ward turning at its end. */
export function Dungeon() {
  const chanting = useCue("distant-chanting");
  return (
    <div className="dungeon">
      <div className="dungeon-torchlight">
        <span />
      </div>
      <span className="dungeon-wardlight" {...chanting} />

      <span className="dungeon-wall" style={{ backgroundImage: WALL }} />
      <svg className="dungeon-vault" viewBox="0 0 100 105">
        <path
          className="dungeon-far-wall"
          d={`${line(INNER.map((point) => recede(point, FAR)))}Z`}
        />
        {VAULT.map(([shade, d]) => (
          <path key={shade} d={d} fillOpacity={shade} />
        ))}
        <path className="dungeon-joints" d={FAR_WALL + FLAGS} />
      </svg>

      <div className="dungeon-ward" {...chanting}>
        <span>
          <svg viewBox="-50 -50 100 100">
            <circle
              r="48"
              pathLength="100"
              strokeDasharray="31 2 18 1 9 4 35 0"
            />
            <circle
              r="34"
              pathLength="100"
              strokeDasharray="12 1 40 3 26 2 16 0"
            />
            {RING.map((i) => (
              <path
                key={i}
                d={MARKS[i % MARKS.length]}
                transform={`rotate(${round((i * 360) / 21)}) translate(0 -41)`}
              />
            ))}
          </svg>
        </span>
        <span>
          <svg viewBox="-50 -50 100 100">
            <path
              d={STAR}
              pathLength="100"
              strokeDasharray="22 2 37 1 30 3 5 0"
            />
            <circle r="29" pathLength="100" strokeDasharray="44 5 28 2 21 0" />
            <circle r="9" />
          </svg>
        </span>
      </div>

      <div className="dungeon-torch">
        <svg className="dungeon-bracket" viewBox="0 0 40 80">
          <path d="M11 34h18v26l-9 6-9-6z" />
          <path d="M16.5 20h7L22 74l-2 4-2-4z" className="dungeon-haft" />
          <path d="M14 38h12v5H14zM15 52h10v4H15z" />
          <path d="M11 6h18l-4 17H15z" />
          <path
            d="M10 6h20M12.5 14h15M14 38h12M15 52h10"
            className="dungeon-hot"
          />
        </svg>
        <span className="dungeon-flame" />
        <span className="dungeon-flame" />
        <span className="dungeon-flame" />
        <i />
        <i />
        <i />
      </div>

      {DUST.map(([x, y, size, drift, start]) => (
        <span
          key={x}
          className="dungeon-dust"
          style={
            {
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              height: size,
              "--drift": `${drift}s`,
              "--start": `-${start}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
