import { useEffect, useState } from "react";
import { loadLogo } from "@/lib/media/brand";

/** Loads the logo and web fonts so canvas text renders in the brand font. */
export function useBrandReady() {
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [fontsTick, setFontsTick] = useState(0);
  useEffect(() => {
    loadLogo().then(setLogo).catch(() => setLogo(null));
    Promise.all([
      document.fonts.load("900 40px Montserrat"),
      document.fonts.load("800 40px Montserrat"),
      document.fonts.load("italic 800 40px Montserrat"),
      document.fonts.load("600 40px Montserrat"),
    ]).then(() => setFontsTick((n) => n + 1)).catch(() => undefined);
  }, []);
  return { logo, fontsTick };
}
