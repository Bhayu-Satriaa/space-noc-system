import logo from "./logo-spacenet.png";

/** Logo putih untuk latar gelap. Hiasan saja, karena namanya selalu tertulis di sebelahnya. */
export function Logo({ className = "" }: { className?: string }) {
  return <img src={logo.src} alt="" width={logo.width} height={logo.height} className={`shrink-0 brightness-0 invert ${className}`} />;
}
