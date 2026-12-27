import { useCue } from "../cues";

/** The lamp's light on the water: how far down each streak lies, and its
    width and strength in %. */
const STREAKS = [
  [1.2, 9, 100],
  [3.6, 15, 90],
  [6.4, 11, 80],
  [9.6, 20, 66],
  [13.2, 14, 52],
  [17.4, 24, 38],
  [22.4, 17, 26],
  [28.4, 28, 16],
] as const;

/** Wider and fainter outlines, one inside the other: a soft edge, unblurred. */
const SOFTNESS = [16, 14, 12, 10, 8, 6, 4, 2, 0] as const;

/** Bow to the left, stern gallows to the right; the waterline is y = 112. */
function Hull() {
  return (
    <svg viewBox="0 0 200 112">
      {/* Mast and stays, the lamp's arm, and the gallows for the line. */}
      <path
        className="rigging"
        d="M84 88V12M84 14L13 69M84 14L183 41M84 26L64 31V37M159 86L184 40L176 86M165 74H179M186 41L191 112"
      />
      <path d="M8 67C42 81 122 91 190 80L183 118H38C24 104 14 88 8 67Z" />
      <path d="M95 90L97 57H92V53H131V57H127L128 90ZM133 88V78H150V86Z" />
      {/* The lantern's cap and foot. */}
      <path d="M58 39L62 35H66L70 39ZM60 47H68V49H60Z" />
      {/* Someone, watching the water. */}
      <path d="M41 81C40 72 41 65 45 63C43 58 46 55 49 56C52 57 52 61 50 63C54 66 54 74 53 84Z" />
      <path
        className="lit"
        d="M11 69C34 78 60 83 90 86M97 58L96 83M53 67L53 80"
      />
    </svg>
  );
}

/** A lamplit boat on black water, a trench below, and what lives in it. */
export function Deep() {
  const rising = useCue("it-rises");
  return (
    <div className="deep">
      <span className="water" />
      <div className="beast" {...rising}>
        <svg viewBox="0 0 1000 200">
          {SOFTNESS.map((width) => (
            <path
              key={width}
              strokeWidth={width}
              d="M10 96C6 60 40 26 96 20C140 15 176 27 206 30Q236 28 252 19Q254 27 268 28Q300 24 320 11Q322 21 338 23Q372 18 392 5Q394 17 412 21Q440 19 458 9Q461 21 476 24Q500 23 514 16Q518 27 542 30C620 40 690 62 760 70C840 78 900 50 994 66C905 68 850 96 786 94C850 106 910 98 978 128C896 118 836 122 770 110C820 134 852 150 896 186C826 156 770 142 700 128C610 140 540 196 400 199C260 200 150 190 80 170C40 156 14 130 10 96Z"
            />
          ))}
        </svg>
        <span className="eye" {...rising} />
      </div>
      <span className="swell" />
      <span className="swell" />
      <span className="swell" />
      <span className="fog" />
      <div className="boat" {...rising}>
        <span className="line" />
        <span className="ring" />
        <div className="mirror">
          <div className="hull">
            <Hull />
          </div>
        </div>
        {STREAKS.map(([top, width, strength]) => (
          <span
            key={top}
            className="streak"
            style={{
              top: `${top}cqmin`,
              width: `${width}%`,
              opacity: strength / 100,
            }}
          />
        ))}
        <div className="hull">
          <span className="halo" />
          <Hull />
          <span className="lamp" />
        </div>
      </div>
      <span className="fog" />
    </div>
  );
}
