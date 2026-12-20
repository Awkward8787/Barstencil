import { AWKBEATS_URL, requestAwkbeatsSite } from "../../shared/brand/awkbeats";
import logo from "../assets/awkbeats-logo.png";

export function PoweredByAwkbeats({ variant = "chrome" }: { variant?: "chrome" | "watermark" }) {
  const watermark = variant === "watermark";
  const size = watermark ? 18 : 22;
  return (
    <a
      className={watermark ? "powered-by is-watermark" : "powered-by"}
      href={AWKBEATS_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Powered by AWKbeats"
      onClick={(event) => {
        const opener = window.barstencil?.links?.openExternal;
        if (!opener) return;
        event.preventDefault();
        void requestAwkbeatsSite(opener);
      }}
    >
      <img src={logo} alt="" width={size} height={size} />
      <span className="powered-by-kicker">Powered by</span>
      <span className="powered-by-name">AWKbeats</span>
    </a>
  );
}
