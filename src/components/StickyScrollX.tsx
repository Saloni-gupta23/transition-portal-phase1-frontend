// components/StickyScrollX.tsx
// Wide tables scroll sideways, but their own scrollbar sits under the last row,
// so reaching it meant scrolling the whole page down first. This keeps a
// scrollbar pinned to the bottom of the screen instead, in step with the table.
//
// `sticky` stops working under an ancestor with overflow hidden/auto: wrappers
// clipping rounded corners between this and the page must use overflow-clip.
// The negative bottom cancels <main>'s py-6 md:py-8, or rows show below the bar.
import { useEffect, useRef, useState, type ReactNode } from "react";

export function StickyScrollX({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [overflowing, setOverflowing] = useState(false);

  // Watches the table too: expanding a DOI column widens it without resizing
  // the wrapper around it.
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const measure = () => {
      setScrollWidth(content.scrollWidth);
      setOverflowing(content.scrollWidth > content.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    if (content.firstElementChild) observer.observe(content.firstElementChild);
    return () => observer.disconnect();
  }, []);

  const follow = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (from && to && to.scrollLeft !== from.scrollLeft) {
      to.scrollLeft = from.scrollLeft;
    }
  };

  // The bar is only mounted while the table overflows, so it starts at 0.
  useEffect(() => {
    if (overflowing) follow(contentRef.current, barRef.current);
  }, [overflowing]);

  return (
    <>
      <div
        ref={contentRef}
        onScroll={() => follow(contentRef.current, barRef.current)}
        className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {overflowing && (
        <div
          ref={barRef}
          onScroll={() => follow(barRef.current, contentRef.current)}
          className="sticky -bottom-6 z-10 overflow-x-auto border-t border-border bg-card md:-bottom-8"
        >
          <div style={{ width: scrollWidth, height: 1 }} />
        </div>
      )}
    </>
  );
}
