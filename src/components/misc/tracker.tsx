import { useLocation } from "react-router";
import { useEffect, useLayoutEffect } from "react";
import { canTrackUser } from "../../utils/conf";

let currentCategory = "Home";

type Ga = NonNullable<typeof window.ga>;

declare global {
  interface Window {
    __loadGa?: () => Ga;
  }
}

export function PageCategory({ category }: { category: string }) {
  useLayoutEffect(() => {
    const oldCategory = currentCategory;
    currentCategory = category;
    return () => {
      currentCategory = oldCategory;
    };
  }, [category]);
  return null;
}

function TrackerImpl() {
  const loc = useLocation();
  useEffect(() => {
    let cancelled = false;
    window.requestAnimationFrame(() => {
      if (cancelled) {
        return;
      }
      const title = document.title;
      if (window.ga) {
        window.ga("send", {
          hitType: "pageview",
          page: loc.pathname,
          title: `${currentCategory} ${title}`,
          contentGroup1: currentCategory,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loc.pathname]);
  return null;
}

export default function Tracker() {
  if (import.meta.env.DEV) {
    return null;
  }
  if (!canTrackUser()) {
    return null;
  }
  if (!window.__loadGa) {
    return null;
  }
  window.__loadGa();
  return <TrackerImpl />;
}
