import { useEffect, useMemo, useState } from "react";

const TICK_MS = 30;
const MAX_TICKS = 110; // long answers finish in about 3 seconds

/**
 * Reveals a text word by word, like a streamed reply.
 * The backend sends the whole answer at once, so this is only a reading aid:
 * the words appear in the pace of reading instead of as one big block.
 */
export function useTypewriter(text: string, enabled: boolean): { shown: string; done: boolean } {
  const words = useMemo(() => text.match(/\S+\s*/g) ?? [], [text]);
  const [count, setCount] = useState(enabled ? 0 : words.length);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!enabled || reduceMotion) {
      setCount(words.length);
      return;
    }
    setCount(0);
    const step = Math.max(1, Math.ceil(words.length / MAX_TICKS));
    const timer = setInterval(() => {
      setCount((current) => Math.min(current + step, words.length));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [words, enabled]);

  const done = count >= words.length;
  return { shown: done ? text : words.slice(0, count).join(""), done };
}
