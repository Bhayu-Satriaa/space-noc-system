import logo from "./logo-spacenet.png";
import gaya from "./orbit.module.css";

export const latarOrbit = gaya.latar;

const BINTANG = [
  ["6%", "14%", "0s"],
  ["88%", "8%", "1s"],
  ["95%", "70%", "2s"],
  ["3%", "82%", "0.5s"],
  ["50%", "97%", "1.5s"],
];

/** Animasi planet dan roket dari web company profile Spacenet. Hiasan saja. */
export function Orbit() {
  return (
    <div className={gaya.orbit} aria-hidden="true">
      {BINTANG.map(([left, top, animationDelay]) => (
        <span key={left} className={gaya.bintang} style={{ left, top, animationDelay }} />
      ))}
      <div className={gaya.cincin} style={{ inset: 0 }} />
      <div className={gaya.cincin} style={{ inset: "12%" }} />
      <div className={gaya.cincin} style={{ inset: "26%", opacity: 0.7 }} />
      <div className={gaya.cahaya} />
      <svg viewBox="0 0 400 400" className={gaya.lintasan}>
        <g className={gaya.putar}>
          <ellipse cx="200" cy="200" rx="190" ry="74" fill="none" stroke="#3fb2f5" strokeWidth="1.5" transform="rotate(-28 200 200)" opacity=".7" />
          <circle cx="352" cy="110" r="7" fill="#3fb2f5" />
        </g>
        <g className={gaya.putarBalik}>
          <circle cx="200" cy="200" r="150" fill="none" stroke="#1e9be6" strokeDasharray="3 9" opacity=".6" />
          <circle cx="200" cy="50" r="5" fill="#1e9be6" />
        </g>
      </svg>
      <div className={gaya.orbitRoket}>
        <svg className={gaya.roket} viewBox="0 0 40 72">
          <path className={gaya.api} d="M14 52 20 70 26 52Z" fill="#fbbf24" />
          <path className={gaya.api} d="M16.5 52 20 63 23.5 52Z" fill="#fff7ed" />
          <path d="M20 2C10 12 8 26 10 46h20c2-20 0-34-10-44Z" fill="#e8f4ff" />
          <path d="M20 2c-4 4-6.5 9-7.8 14h15.6C26.5 11 24 6 20 2Z" fill="#1e9be6" />
          <circle cx="20" cy="26" r="5" fill="#1b2442" stroke="#3fb2f5" strokeWidth="2" />
          <path d="M10 34 2 46v6l8-4ZM30 34l8 12v6l-8-4Z" fill="#1683c7" />
          <rect x="13" y="46" width="14" height="6" rx="2" fill="#2b3760" />
        </svg>
      </div>
      <div className={gaya.planet}>
        <img src={logo.src} alt="" width={logo.width} height={logo.height} />
      </div>
    </div>
  );
}
