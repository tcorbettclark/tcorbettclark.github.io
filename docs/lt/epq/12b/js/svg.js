/* SVG element construction shared by the distribution views and the loss chart. */
"use strict";

window.Svg = (function () {
  function el(tag, attrs) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const key in attrs) {
      if (attrs[key] == null) continue;
      node.setAttribute(key, attrs[key]);
    }
    return node;
  }

  return { el };
})();
