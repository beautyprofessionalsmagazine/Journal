import Image from "next/image";
import { sponsors } from "@/features/sponsors/data/sponsors";

export function SponsorsStrip() {
  return <div className="partner-grid">{sponsors.map(sponsor => <details className="partner" key={sponsor.id}>
    <summary><span className="partner-logo" data-sponsor={sponsor.id}><Image src={sponsor.logo} alt="" width={220} height={96} sizes="220px" /></span><span>{sponsor.name}</span><span className="partner-details-label">About this partner</span></summary>
    <div>{sponsor.description.map((paragraph,i) => <p key={i}>{paragraph}</p>)}</div>
  </details>)}</div>;
}
