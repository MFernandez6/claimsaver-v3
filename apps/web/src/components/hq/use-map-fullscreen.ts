"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

const TABBABLE = 'button:not([disabled]), a[href], [tabindex="0"]';

/** Use the display's fullscreen mode when possible; iPhone and embedded browsers can fill the viewport instead. */
export function useMapFullscreen() {
  const stage = useRef<HTMLDivElement>(null);
  const toggleButton = useRef<HTMLButtonElement>(null);
  const open = useRef(false);
  const [immersive, setImmersive] = useState(false);

  async function close() {
    open.current = false;
    setImmersive(false);
    if (document.fullscreenElement === stage.current) await document.exitFullscreen().catch(() => undefined);
  }

  function toggle() {
    if (open.current) {
      void close();
      return;
    }
    const target = stage.current;
    if (!target) return;
    open.current = true;
    setImmersive(true);
    // Call in the click's user-activation window, not in an effect.
    if (document.fullscreenEnabled && target.requestFullscreen) {
      void target.requestFullscreen().then(() => {
        if (!open.current && document.fullscreenElement === target) return document.exitFullscreen();
      }).catch(() => undefined);
    }
  }

  useEffect(() => {
    const target = stage.current;
    if (!target) return;
    let wasNative = false;
    function syncNative() {
      if (document.fullscreenElement === target) {
        wasNative = true;
      } else if (wasNative) {
        wasNative = false;
        open.current = false;
        setImmersive(false);
        toggleButton.current?.focus({ preventScroll: true });
      }
    }
    document.addEventListener("fullscreenchange", syncNative);
    return () => {
      document.removeEventListener("fullscreenchange", syncNative);
      open.current = false;
      if (document.fullscreenElement === target) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const target = stage.current;
    if (!immersive || !target) return;
    // Keep both tab focus and assistive-technology navigation inside the viewport fallback.
    const locked: HTMLElement[] = [];
    for (let node: HTMLElement = target; node.parentElement && node !== document.body; node = node.parentElement) {
      for (const sibling of node.parentElement.children) {
        if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) {
          sibling.inert = true;
          locked.push(sibling);
        }
      }
    }
    return () => { for (const sibling of locked) sibling.inert = false; };
  }, [immersive]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!open.current) return;
    if (event.key === "Escape") {
      event.preventDefault();
      void close().then(() => toggleButton.current?.focus({ preventScroll: true }));
      return;
    }
    if (event.key !== "Tab") return;
    const elements = [...event.currentTarget.querySelectorAll<HTMLElement>(TABBABLE)]
      .filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  return { stage, toggleButton, immersive, close, toggle, onKeyDown };
}
