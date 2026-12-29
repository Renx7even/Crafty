export function Valley() {
  return (
    <svg className="valley" viewBox="0 0 400 160" aria-hidden="true">
      <defs>
        <linearGradient id="mist" x2="0" y2="1">
          <stop stopColor="#eed9b8" />
          <stop offset="1" stopColor="#fff4d7" />
        </linearGradient>
        <filter id="etch">
          <feTurbulence
            baseFrequency=".65"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <rect width="400" height="160" fill="url(#mist)" />
      <circle cx="270" cy="60" r="39" fill="#d47348" />
      <path
        fill="#fef1d5"
        d="M180 50l100-3 48 3zm64 13 94-2 45 3zM0 30l130 6H0"
      />
      <path
        fill="#a5a991"
        d="M0 70l37-23 10 4 14-8 27 8 45-32 15 13 4-2 29 30 18-10 44 32 37-13 16 3 39-22 65 9v100H0"
      />
      <path
        fill="#fff1d7"
        d="M74 74l59-55 15 13 4-2 29 30-28-20 4 11-25-22-18 24 9-20z"
      />
      <path
        fill="#658479"
        d="M0 58l72 40 60-41 20 11 10-2 44 23 26-6 26 14 93-37 49-20v120H0"
      />
      <g fill="#334f46">
        <path d="M0 67q83 44 123 45l67 18 69-26 23-16 46-10 72-16v98H0" />
        {[279, 292, 304, 318, 332].map((x, i) => {
          const y = [65, 47, 30, 53, 63][i];
          return (
            <g key={x}>
              <path d={`M${x} 95V${y}h-3l9 -18 9 18h-3V95z`} />
              <path fill="#ffd9a0" d={`M${x + 4} ${y + 6}h2v6h-2z`} />
            </g>
          );
        })}
        <path d="M310 15V4l20 4-20 3" fill="#ae4528" />
      </g>
      <path
        fill="#ebce99"
        d="M184 123q100 5 21 12t57 25h-96q-31-16 29-22t-11-15"
      />
      <g fill="#163b32">
        {Array.from({ length: 54 }, (_, i) => {
          const x = i < 32 ? i * 5 : 400 - (i - 32) * 4;
          const h =
            (i < 32 ? 160 - x : x - 310) * (0.3 + 0.4 * Math.sin(i * 12) ** 2) +
            10;
          return (
            <path
              key={i}
              transform={`translate(${x} 160) scale(${h / 100})`}
              d="M-3 0v-16h-22l14-21h-9l13-23h-7L0-100l14 40H7l13 23h-9l14 21H3V0"
            />
          );
        })}
      </g>
      <path
        fill="none"
        stroke="#34473d"
        strokeWidth="1.6"
        d="M200 31q6 0 9 5 3-6 10-7m-31 13 6 3 6-5m22-21 6 3 5-5"
      />
      <rect width="400" height="160" filter="url(#etch)" opacity=".16" />
    </svg>
  );
}
