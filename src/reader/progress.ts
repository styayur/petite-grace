import { useLayoutEffect, useRef } from "preact/hooks";

// An explicit destination can be the second page of a spread, or share
// the last possible scroll position with another page.
export function alignPage(root: HTMLElement, target: HTMLElement) {
  const top =
    root.scrollTop + target.getBoundingClientRect().top - root.getBoundingClientRect().top - 12;
  root.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  return root.scrollTop;
}

export function useReadingProgress(
  rootRef: { current: HTMLElement | null },
  attribute: "page" | "slide",
  ready: boolean,
  layout: string,
  scale: number,
  current: number,
  setCurrent: (page: number) => void,
  save: (state: { page: number }) => void,
) {
  const aligned = useRef<number | null>(null);
  function position(page: number) {
    const root = rootRef.current;
    const element = root?.querySelector<HTMLElement>("[data-" + attribute + '="' + page + '"]');
    if (root && element) aligned.current = alignPage(root, element);
  }
  useLayoutEffect(() => {
    if (!ready) return;
    position(current);
    save({ page: current });
  }, [ready, layout, scale]);
  function jump(page: number) {
    position(page);
    setCurrent(page);
    save({ page });
  }
  function handleScroll() {
    const root = rootRef.current;
    if (!ready || !root || root.scrollTop === aligned.current) return;
    aligned.current = null;
    const origin = root.getBoundingClientRect().top + 12;
    let best = Infinity,
      page = current;
    for (const item of root.querySelectorAll<HTMLElement>("[data-" + attribute + "]")) {
      const delta = Math.abs(item.getBoundingClientRect().top - origin);
      if (delta < best) {
        best = delta;
        page = Number(item.dataset[attribute]);
      }
    }
    if (page !== current) {
      setCurrent(page);
      save({ page });
    }
  }
  return { jump, handleScroll };
}
