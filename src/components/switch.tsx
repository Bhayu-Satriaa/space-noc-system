/** Gambar switch jaringan untuk halaman login. Hiasan saja, lampunya tidak menunjukkan keadaan sebenarnya. */
export function GambarSwitch() {
  const port = Array.from({ length: 24 }, (_, i) => {
    const kolom = i % 12;
    return { x: 74 + kolom * 34 + (kolom >= 6 ? 14 : 0), y: i < 12 ? 34 : 76, warna: i === 7 ? "#e2a336" : [3, 10, 17, 22].includes(i) ? "#4b5254" : "#4fb57a" };
  });
  return (
    <svg viewBox="0 0 520 140" aria-hidden="true" className="w-full">
      <path d="M2 18h30v104H2zM488 18h30v104h-30z" fill="#363d40" />
      <path d="M12 34h10M12 106h10M498 34h10M498 106h10" stroke="#14191b" strokeWidth="7" strokeLinecap="round" />
      <rect x="28" y="8" width="464" height="124" rx="6" fill="#262c2f" stroke="#454d50" />
      <path d="M34 9.5h452" stroke="#5b6468" />
      <rect x="42" y="60" width="12" height="20" rx="2" fill="#14191b" />
      <circle cx="48" cy="44" r="3" fill="#4fb57a" />
      {port.map((p) => (
        <g key={`${p.x}-${p.y}`}>
          <rect x={p.x + 2} y={p.y - 9} width="8" height="4" rx="1" fill={p.warna} />
          <rect x={p.x} y={p.y} width="26" height="24" rx="2" fill="#0d1112" stroke="#454d50" />
          <path d={`M${p.x + 6} ${p.y + 1}v5M${p.x + 10} ${p.y + 1}v5M${p.x + 16} ${p.y + 1}v5M${p.x + 20} ${p.y + 1}v5`} stroke="#9a8046" strokeWidth="1.5" />
          <path d={`M${p.x + 8} ${p.y + 24}v-4h10v4`} fill="none" stroke="#454d50" />
        </g>
      ))}
    </svg>
  );
}
