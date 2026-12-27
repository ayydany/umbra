import type { CSSProperties } from "react";

import { useCue } from "../cues";

/** A quadratic curve: from, control, to. */
type Curve = readonly [number, number, number, number, number, number];

/** Draws something at even steps along a curve, given its place and heading. */
function along(
  [x0, y0, cx, cy, x1, y1]: Curve,
  steps: number,
  draw: (x: number, y: number, heading: number, t: number, i: number) => string,
) {
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps;
    const u = 1 - t;
    return draw(
      u * u * x0 + 2 * u * t * cx + t * t * x1,
      u * u * y0 + 2 * u * t * cy + t * t * y1,
      Math.atan2(u * (cy - y0) + t * (y1 - cy), u * (cx - x0) + t * (x1 - cx)),
      t,
      i,
    );
  }).join("");
}

/**
 * Places an outline, drawn from (0,0) to its tip at (1,0), as a path. Rounded,
 * so that every browser and the pre-built page agree on it.
 */
const place =
  (outline: readonly (readonly [number, number, number, number])[]) =>
  (x: number, y: number, angle: number, length: number) => {
    const [cos, sin] = [Math.cos(angle) * length, Math.sin(angle) * length];
    let [fromX, fromY] = [Math.round(x), Math.round(y)];
    const start = `M${fromX} ${fromY}`;
    const curves = outline.map(([cx, cy, px, py]) => {
      const to = (across: number, up: number) => [
        Math.round(x + across * cos - up * sin) - fromX,
        Math.round(y + across * sin + up * cos) - fromY,
      ];
      const [control, end] = [to(cx, cy), to(px, py)];
      fromX += end[0] ?? 0;
      fromY += end[1] ?? 0;
      return `q${[...control, ...end].join(" ").replaceAll(" -", "-")}`;
    });
    return `${start}${curves.join("")}z`;
  };

/** An oak leaf: four round lobes a side. */
const oakLeaf = place([
  [0.05, 0.16, 0.2, 0.07],
  [0.24, 0.42, 0.42, 0.11],
  [0.5, 0.52, 0.66, 0.12],
  [0.78, 0.38, 0.86, 0.09],
  [1, 0.14, 1, 0],
  [1, -0.14, 0.86, -0.09],
  [0.78, -0.38, 0.66, -0.12],
  [0.5, -0.52, 0.42, -0.11],
  [0.24, -0.42, 0.2, -0.07],
  [0.05, -0.16, 0, 0],
]);

/** The rib down the middle of one. */
const rib = place([[0.4, 0, 0.88, 0]]);

/** A fern's leaflet, or a blade of grass. */
const blade = place([
  [0.35, 0.16, 1, 0],
  [0.45, -0.12, 0, 0],
]);

const stems = (curves: readonly Curve[]) =>
  curves
    .map(([x0, y0, cx, cy, x1, y1]) => `M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`)
    .join("");

/** Oak leaves, or only their ribs, on both sides of each twig. */
const leaves = (
  twigs: readonly Curve[],
  size: number,
  draw: typeof oakLeaf,
  wanted: (n: number) => boolean = () => true,
) =>
  twigs
    .map((twig, n) =>
      along(twig, 9, (x, y, heading, t, i) =>
        wanted(i + n)
          ? draw(
              x,
              y,
              heading + (t === 1 ? 0 : (i % 2 ? 1 : -1) * (0.75 + (i % 4) / 6)),
              size * (0.8 + ((i * 5 + n * 3) % 7) / 16),
            )
          : "",
      ),
    )
    .join("");

/** Leaflets in pairs, shrinking to the tip of each frond. */
const fern = (fronds: readonly Curve[]) =>
  fronds
    .map((frond) =>
      along(frond, 15, (x, y, heading, t) => {
        const length = 46 * Math.sin(Math.PI * (0.22 + 0.76 * t));
        return (
          blade(x, y, heading + 1.15, length) +
          blade(x, y, heading - 1.15, length)
        );
      }),
    )
    .join("");

const LEFT_TWIGS: readonly Curve[] = [
  [0, 40, 170, 10, 350, 120],
  [110, 32, 180, 90, 180, 210],
  [220, 45, 310, 30, 410, 62],
  [0, 110, 70, 130, 92, 250],
  [30, 20, 110, -20, 260, 10],
];
const RIGHT_TWIGS: readonly Curve[] = [
  [420, 30, 300, 0, 130, 70],
  [330, 18, 260, 80, 240, 170],
  [420, 80, 380, 130, 370, 260],
  [220, 30, 130, 0, 30, 20],
];
const FAR_TWIGS: readonly Curve[] = [
  [420, 0, 300, 60, 200, 60],
  [330, 40, 280, 110, 290, 160],
  [240, 0, 140, 30, 70, 100],
  [150, 0, 80, 0, 0, 40],
];
const FRONDS: readonly Curve[] = [
  [150, 300, 120, 120, 10, 90],
  [160, 300, 170, 90, 110, 10],
  [170, 300, 210, 110, 290, 50],
  [180, 300, 240, 200, 350, 170],
];

/** Blades of grass along the top of a bank, taller here and there. */
const GRASS = along([0, 50, 500, 14, 1000, 40], 150, (x, y, _, t, i) =>
  blade(
    x,
    y + 8,
    -Math.PI / 2 + ((i * 7) % 11) / 13 - 0.4,
    15 + ((i * 13) % 17) + 7 * Math.sin(t * 40),
  ),
);

/** Trees beyond the clearing: where each stands, its girth and its lean. */
type Tree = readonly [number, number, number];
const FAR_TREES: readonly Tree[] = [
  [250, 24, 30],
  [610, 30, -24],
  [790, 20, 16],
  [1010, 26, -14],
  [1130, 18, 22],
  [1420, 24, 20],
];
const NEARER_TREES: readonly Tree[] = [
  [120, 56, -20],
  [430, 66, 34],
  [905, 44, -30],
  [1290, 38, 36],
  [1510, 60, -20],
];

/** A bare trunk, rooted in the grass and forked high up. */
const trees = (stand: readonly Tree[]) =>
  stand
    .map(([x, w, lean]) => {
      const mid = x + lean;
      const top = x + lean * 2;
      return (
        `M${mid} 460Q${mid + w} 300 ${top + w * 2.6} 0h${w * 0.5}Q${mid + w * 1.6} 320 ${mid + w * 0.8} 500Z` +
        `M${x - w * 0.5} 806Q${x} 780 ${mid} 440L${top} 0h${w * 0.7}L${mid + w * 0.8} 440Q${x + w} 780 ${x + w * 1.5} 808Q${x + w} 800 ${x + w * 0.7} 816Q${x + w * 0.2} 800 ${x - w * 0.5} 806Z`
      );
    })
    .join("");

/** Sun down the side of each trunk that faces it. */
const sunlitSides = (stand: readonly Tree[]) =>
  stand
    .map(([x, w, lean]) => {
      const mid = x + lean;
      return `M${mid + w * 0.8} 330Q${mid + w * 0.7} 700 ${x + w * 1.3} 803Q${x + w * 0.5} 740 ${mid + w * 0.8} 330Z`;
    })
    .join("");

/** Shafts of sun: where each comes in, its width, and how slowly it breathes. */
const SHAFTS = [
  [103, 10, 11],
  [90, 15, 13],
  [80, 7, 9],
  [71, 12, 17],
] as const;

/** Motes and sprites: where each starts, and how long it takes to drift. */
const MOTES = [
  [58, 12, 19],
  [66, 34, 26],
  [74, 8, 23],
  [83, 40, 31],
  [90, 18, 21],
  [49, 38, 28],
  [79, 58, 24],
  [38, 52, 33],
] as const;
const SPRITES = [
  [88, 50, 41, 13],
  [60, 14, 53, 19],
  [13, 58, 47, 23],
] as const;

/** The sprite nearest to where a sound comes from, `pan` being -1 to 1. */
const nearestSprite = (pan: number) =>
  SPRITES.toSorted(
    ([a], [b]) => Math.abs(a - 50 - pan * 50) - Math.abs(b - 50 - pan * 50),
  )[0];

/** Something small and bright that winks in when it is heard. */
function Sprite({ sprite }: { sprite: (typeof SPRITES)[number] }) {
  const [x, y, drift, wink] = sprite;
  const cue = useCue("sprites", ({ pan }) => nearestSprite(pan) === sprite);
  return (
    <span
      className="sprite"
      style={
        {
          "--x": x,
          "--y": y,
          "--drift": drift,
          "--wink": wink,
        } as CSSProperties
      }
    >
      <svg viewBox="0 0 40 40" {...cue}>
        <path d="M20 21Q4 2 5 14T20 21Q36 2 35 14T20 21Q8 24 11 32T20 21Q32 24 29 32T20 21Z" />
        <circle cx="20" cy="20" r="3.2" />
      </svg>
    </span>
  );
}

/** Something in the light between the trees, there while the grove sings. */
function Stag() {
  return (
    <svg className="stag" viewBox="0 0 120 140" {...useCue("the-grove-sings")}>
      <path d="M12 50l5-6q8-3 13-9l5-2 11-5-4 9q5 14 14 20 18 6 36 3 13 0 15 11 1 4 3 6l-4 2q0 9-3 14l-1 13 4 28h-4l-6-27-1-12-1 12 1 27h-4l-3-28q1-10-3-15-12 4-26 1l-1 15 2 27h-4l-4-26-1-13-5 11-1 12 4 7-3 2-6-9 3-15q0-7-1-12-9-8-10-20-1-10-6-16-7 1-13 1z" />
      <path
        className="antlers"
        d="M33 38Q30 22 18 14M31 27Q22 26 14 28M27 20Q28 12 26 4M36 37Q42 22 56 16M40 27Q50 28 58 27M47 20Q46 10 50 3"
      />
    </svg>
  );
}

/** Deep shade under old oaks, looking towards a sunlit clearing. */
export function Glade() {
  return (
    <div className="glade">
      <div className="meadow" />
      <svg
        className="far-trees"
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMaxYMax slice"
      >
        <path d={trees(FAR_TREES)} />
        <path d={trees(NEARER_TREES)} />
        <path d={sunlitSides(NEARER_TREES)} />
      </svg>

      <Stag />

      {SHAFTS.map(([x, width, breath]) => (
        <span
          key={x}
          className="shaft"
          style={
            { "--x": x, "--width": width, "--breath": breath } as CSSProperties
          }
        />
      ))}
      <div className="canopy" />
      <Bough className="far-bough" twigs={FAR_TWIGS} size={44} />

      <svg
        className="bank"
        viewBox="0 0 1000 200"
        preserveAspectRatio="xMidYMin slice"
      >
        <path d={`M1000 40Q500 14 0 50V200H1000Z${GRASS}`} />
      </svg>
      {/* The spring, ringed with stones. */}
      <div className="spring">
        <div className="water" />
        <span className="ripple" />
        <span className="ripple" />
        <span className="glint" />
        <span className="glint" />
        <svg viewBox="0 0 620 160">
          <path
            fill="#223a28"
            d="M20 84Q14 44 62 42T112 74Q104 96 62 98T20 84ZM96 50Q104 16 150 14T206 38Q204 58 156 62T96 50ZM470 40Q478 10 520 14T568 48Q560 66 520 66T470 40ZM540 92Q536 54 580 58T618 96Q606 118 576 116T540 92ZM70 122Q70 98 110 98T152 126Q140 144 108 142T70 122Z"
          />
          <path
            fill="#6d8048"
            d="M26 66Q34 46 62 46T106 66Q66 54 26 66ZM102 40Q116 18 150 18T200 34Q150 24 102 40ZM478 32Q492 14 520 18T562 42Q524 24 478 32ZM546 80Q552 60 580 62T614 88Q584 68 546 80ZM76 114Q84 102 110 102T146 120Q112 108 76 114Z"
          />
        </svg>
      </div>

      {MOTES.map(([x, y, drift]) => (
        <span
          key={x}
          className="mote"
          style={{ "--x": x, "--y": y, "--drift": drift } as CSSProperties}
        />
      ))}
      {SPRITES.map((sprite) => (
        <Sprite key={sprite[0]} sprite={sprite} />
      ))}

      {["left", "right"].map((side) => (
        <svg
          key={side}
          className={`trunk ${side}-trunk`}
          viewBox="0 0 200 1000"
          preserveAspectRatio="none"
        >
          <path d="M0 0H124C108 200 104 500 116 740 124 860 150 950 200 1000H0Z" />
          <path
            className="bark"
            d="M22 0Q46 300 24 620 34 300 22 0M58 60Q34 400 74 1000 46 400 58 60M88 0Q74 240 90 520 82 240 88 0M104 240Q92 500 112 900 100 500 104 240M8 300Q24 600 6 1000 14 600 8 300M42 520Q52 760 44 1000 38 760 42 520"
          />
        </svg>
      ))}

      {/* A traveller's pack, bedroll, staff, and boots at last off. */}
      <svg className="pack" viewBox="-70 0 230 200">
        <path
          fill="none"
          stroke="#7a5f38"
          strokeWidth="5"
          strokeLinecap="round"
          d="M28 196Q44 110 70 14Q76 0 86 8Q92 18 80 22"
        />
        <path
          fill="#4a3d24"
          d="M58 100Q60 78 92 78T130 100L138 180Q138 194 122 194H70Q52 194 52 180Z"
        />
        <path
          fill="#5f4e2c"
          d="M56 104Q58 78 92 78T132 104L134 134Q94 150 54 134Z"
        />
        <rect fill="#7b4a33" x="48" y="58" width="92" height="25" rx="12" />
        <path
          fill="none"
          stroke="#2a2214"
          strokeWidth="5"
          d="M72 58V160M116 58V160M66 160H78M110 160H122"
        />
        <path
          fill="#3a2a1c"
          d="M-24 142H2V172Q18 176 20 194H-24ZM-62 146H-37V175Q-22 178 -20 196H-62Z"
        />
        <path fill="#6b5234" d="M-27 138H5V149H-27ZM-65 142H-34V153H-65Z" />
      </svg>

      <svg className="fern" viewBox="0 0 360 300">
        <path d={fern(FRONDS)} />
      </svg>
      <svg className="fern" viewBox="0 0 360 300">
        <path d={fern(FRONDS)} />
      </svg>
      <Bough className="left-bough" twigs={LEFT_TWIGS} size={66} />
      <Bough className="right-bough" twigs={RIGHT_TWIGS} size={62} />
    </div>
  );
}

function Bough({
  className,
  twigs,
  size,
}: {
  className: string;
  twigs: readonly Curve[];
  size: number;
}) {
  return (
    <svg className={`bough ${className}`} viewBox="0 0 420 270">
      <path className="twigs" d={stems(twigs)} />
      {[0, 1, 2].map((shade) => (
        <path
          key={shade}
          d={leaves(twigs, size, oakLeaf, (n) => n % 3 === shade)}
        />
      ))}
      <path className="ribs" d={leaves(twigs, size, rib)} />
    </svg>
  );
}
