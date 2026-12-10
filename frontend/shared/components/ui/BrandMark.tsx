import "./BrandMark.css";

/** The logo: the Devanagari letter "सा" from साथी (companion) on saffron. */
export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size, fontSize: size * 0.58 }} aria-hidden>
      सा
    </span>
  );
}
