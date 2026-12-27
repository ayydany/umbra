import { useId, useState, type CSSProperties } from "react";

import type { Cue } from "@/types/cue";

import { useCue } from "../cues";

/** The wall by the window: three lancets are cut out of it. */
const WALL =
  "M-5 -40H105V140H-5Z" +
  "M14 105V30C14 17 20 9 25.2 6C30.5 9 36.4 17 36.4 30V105Z" +
  "M38.8 105V26C38.8 12 44.7 4 50 1C55.3 4 61.2 12 61.2 26V105Z" +
  "M63.6 105V30C63.6 17 69.5 9 74.8 6C80 9 86 17 86 30V105Z";

/** Both shutters, folded back into the room, and the gaps between planks. */
const SHUTTERS = "M12.6 8V105H.8V2Z M87.4 8V105H99.2V2Z";
const PLANKS =
  "M3.9 3.5V105M7 5V105M9.9 6.5V105M96.1 3.5V105M93 5V105M90.1 6.5V105";
const STRAPS =
  "M12.6 22L1.8 19V22.5L12.6 25Z M12.6 80L1.8 82V85.5L12.6 83Z" +
  "M87.4 22L98.2 19V22.5L87.4 25Z M87.4 80L98.2 82V85.5L87.4 83Z";

/** Joints between the blocks of the mullions and jambs. */
const JOINTS =
  "M36.4 40H38.8M36.4 57H38.8M36.4 73H38.8M36.4 88H38.8M61.2 33H63.6M61.2 49H63.6M61.2 66H63.6M61.2 82H63.6" +
  "M12.6 45H14M12.6 68H14M86 38H87.4M86 60H87.4M50 1V-5M25.2 6V-5M74.8 6V-5";

/** Drops running down the panes: across, starting height, seconds, delay. */
const DROPS = [
  ["18%", "14%", 23, -4],
  ["32%", "30%", 31, -17],
  ["46%", "8%", 27, -9],
  ["57%", "24%", 37, -30],
  ["68%", "12%", 29, -21],
  ["81%", "22%", 33, -12],
] as const;

/** Bubbles in the flask: across, size, seconds, delay. */
const BUBBLES = [
  ["21.5%", "1.3%", 17, -0.4],
  ["23.8%", "0.9%", 21, -5],
  ["25.6%", "1.5%", 19, -11],
  ["27.2%", "0.8%", 26, -8],
  ["24.7%", "1%", 29, -19],
] as const;

const vars = (names: string, values: readonly (string | number)[]) =>
  Object.fromEntries(
    names.split(" ").map((name, i) => {
      const value = values[i];
      return [`--${name}`, typeof value === "number" ? `${value}s` : value];
    }),
  ) as CSSProperties;

/** A crooked tower's top room: storm outside, hearth and bench inside. */
export function Storm() {
  return (
    <div className="storm">
      <div className="storm-view">
        <span className="storm-cloud" />
        <Lightning />
        <span className="storm-cloud storm-cloud-low" />
        <Town />
        <span className="storm-rain storm-rain-far" />
        <span className="storm-rain storm-rain-mid" />
        <span className="storm-rain storm-rain-near" />
        <span className="storm-leads" />
        {DROPS.map((drop) => (
          <span
            key={drop[0]}
            className="storm-drop"
            style={vars("x y time delay", drop)}
          />
        ))}
      </div>
      <Room />
      <span className="storm-hearth" />
      <span className="storm-bench" />
      <Notes />
      <Ware />
    </div>
  );
}

/** dB above which thunder is near enough for its lightning to be seen. */
const NEAR = -8;
/** Milliseconds between flashes, at the very least. */
const DARK = 60_000;

/** Picks the thunder that flashes: only what is near, and never often. */
function rareFlashes() {
  let last = -Infinity;
  return ({ gain }: Cue) => {
    const now = performance.now();
    if (gain < NEAR || now - last < DARK) return false;
    last = now;
    return true;
  };
}

function Lightning() {
  const [isSeen] = useState(rareFlashes);
  return <span className="storm-flash" {...useCue("thunder", isSeen)} />;
}

/** The crag, the town's roofs, and a neighbouring tower as crooked as this. */
function Town() {
  return (
    <svg
      className="storm-town"
      viewBox="0 0 1200 200"
      preserveAspectRatio="xMidYMax slice"
    >
      <path
        fill="#334255"
        d="M0 200V120C60 112 90 84 150 90S250 128 320 112S420 70 480 88S640 140 720 122S850 52 920 66S1090 110 1200 84V200Z"
      />
      <path
        fill="#141b26"
        d="M0 200V168H130V158L160 132L190 158V166H226V150L262 118L298 150V160H352V140H346L368 108L390 140H384V166H440L470 142L500 166H556L563 104H553L560 90C572 78 582 60 596 26C600 60 612 78 622 92L628 106H618L622 166H664V152L690 130L716 152V164H770V146L800 122L830 146V160H884V134H878L900 98L922 134H916V160H960L996 134L1032 160H1200V200Z"
      />
      <path
        fill="#ffb36b"
        d="M584 112h9v14h-9zM257 141h7v8h-7zM686 146h6v7h-6z"
      />
    </svg>
  );
}

/** Wall and shutters, then the same shapes again in firelight. */
function Room() {
  // The picture can be on the page more than once.
  const fire = useId();
  return (
    <>
      <svg
        className="storm-room"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <path className="storm-reveal" d={WALL} />
        <path className="storm-wall" fillRule="evenodd" d={WALL} />
        <path className="storm-wood" d={SHUTTERS} />
        <path className="storm-gaps" d={PLANKS} />
        <path className="storm-joints" d={JOINTS} />
        <path className="storm-iron" d={STRAPS} />
      </svg>
      <svg
        className="storm-room storm-firelight"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <radialGradient
            id={fire}
            gradientUnits="userSpaceOnUse"
            cx="-4"
            cy="104"
            r="92"
          >
            <stop offset="0" stopColor="#ff9d5c" stopOpacity="0.75" />
            <stop offset="0.3" stopColor="#e07a42" stopOpacity="0.4" />
            <stop offset="1" stopColor="#a4502c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path fill={`url(#${fire})`} fillRule="evenodd" d={WALL} />
        <path fill={`url(#${fire})`} fillRule="evenodd" d={SHUTTERS + STRAPS} />
      </svg>
    </>
  );
}

/** An open book and a quill in its inkwell, where there is room for them. */
function Notes() {
  return (
    <svg className="storm-notes" viewBox="0 0 220 110">
      <path
        className="storm-solid"
        d="M0 110V104H150V110ZM168 110C164 96 170 90 178 90V84H194V90C202 90 208 96 204 110Z"
      />
      <path
        className="storm-pages"
        d="M5 103L13 88C34 78 58 80 73 92V103ZM145 103L137 88C116 78 92 80 77 92V103Z"
      />
      <path
        className="storm-lines"
        d="M10 99C30 91 54 92 73 100M12 94C32 85 55 86 73 96M140 99C120 91 96 92 77 100M138 94C118 85 95 86 77 96"
      />
      <path
        className="storm-feather"
        d="M187 86C188 60 192 40 212 8C218 34 210 58 191 72"
      />
    </svg>
  );
}

/** The bench: a still coming to the boil over a lamp, a bottle, books. */
function Ware() {
  return (
    <div className="storm-ware">
      <svg viewBox="0 0 600 230">
        <g className="storm-solid">
          <path d="M92 172H208V179H200L214 230H206L192 179H108L94 230H86L100 179H92Z" />
          <path d="M126 230C124 219 134 213 146 213V209H154V213C166 213 176 219 174 230Z" />
          <path d="M286 224H338L342 230H282Z" />
          <path d="M476 212H594V230H476ZM484 192H586V211H484ZM474 175H572V191H474Z" />
          <path d="M508 111H556V117H508ZM508 169H556V175H508ZM511 117H514V169H511ZM550 117H553V169H550Z" />
          <path d="M398 92H414V106H398Z" />
        </g>
        <path
          className="storm-liquid"
          d="M107.7 120A44 44 0 1 0 192.3 120Z M287 206A27 27 0 0 0 337 206Z"
        />
        <path
          className="storm-tincture"
          d="M385 176H427V227H385Z M443 205H459V227H443Z"
        />
        <g className="storm-glass">
          <path d="M140 60V86A48 48 0 1 0 160 86V60" />
          <path d="M136 60C118 50 120 14 150 13C166 13 172 20 184 24C214 34 236 78 309 160L301 166C232 96 206 62 164 60Z" />
          <path d="M302 152V168A30 30 0 1 0 322 168V152" />
          <path d="M399 106V126C399 136 382 138 382 152V230H430V152C430 138 413 136 413 126V106" />
          <path d="M446 180V190C442 192 440 196 440 202V230H462V202C462 196 460 192 456 190V180ZM443 180H459" />
          <path d="M516 117C516 134 530 138 530 143C530 148 516 152 516 169H548C548 152 534 148 534 143C534 138 548 134 548 117Z" />
        </g>
        <path
          className="storm-shine"
          d="M184 108A41 41 0 0 1 190 140M334 184A24 24 0 0 1 336 198M423 156V206M160 24C168 27 178 29 186 35"
        />
      </svg>
      <span className="storm-simmer" />
      <span className="storm-flame" />
      {BUBBLES.map((bubble) => (
        <span
          key={bubble[0]}
          className="storm-bubble"
          style={vars("x size time delay", bubble)}
        />
      ))}
    </div>
  );
}
