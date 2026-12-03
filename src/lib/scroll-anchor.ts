let timer: number | undefined;

/**
 * Turns the browser's scroll anchoring off for `ms`. When a component above
 * the fold changes height on purpose (accordion, carousel stage), Chrome
 * keeps some unrelated node in place and scrolls the page, so the control the
 * user just clicked jumps away. Call it right before the change.
 */
export function holdScrollAnchor(ms = 800) {
  const style = document.documentElement.style;
  style.setProperty("overflow-anchor", "none");
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    style.removeProperty("overflow-anchor");
  }, ms);
}
