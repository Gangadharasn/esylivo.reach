/**
 * Full-bleed background of soft vertical bands, tinted with one colour through
 * a "color" blend so the bands keep their light and shade but take the tint's hue.
 */
export function StripeField({ tint }: { tint: string }) {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      {/* Light source the bands sit on. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 60% at 50% 38%, #e9e9e9 0%, #8a8a8a 38%, #2b2b2b 72%, #111 100%)",
        }}
      />
      {/* 32 bands on desktop, 15 on smaller screens. */}
      <div
        className="desk:[background-size:calc(100%/32)_100%] absolute inset-y-0 -left-[3%] w-[106%] [background-size:calc(100%/15)_100%]"
        style={{
          backgroundImage:
            "linear-gradient(270deg, rgb(255 255 255 / 0.3) 0%, rgb(59 59 59 / 0.3) 87.9%, rgb(255 255 255 / 0.3) 100%)",
          backgroundRepeat: "repeat-x",
        }}
      />
      <div
        className="absolute -inset-[5%] mix-blend-color"
        style={{ backgroundColor: tint }}
      />
    </div>
  );
}
