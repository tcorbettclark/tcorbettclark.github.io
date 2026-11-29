/* Two views of a next-token distribution: ranked bars, and a treemap by area.
 *
 * Both take the same items ({id, token, p}) and call `onChoose(item)` when one is
 * clicked, so a page keeps its own state and this file keeps none.
 */
"use strict";

window.Distribution = (function () {
  const EOS_ID = BrowserLM.EOS_ID;

  function tokenLabel(token) {
    if (token === " ") return "space";
    if (token === "\n") return "newline";
    if (token === "<eos>") return "end";
    if (token === "<unk>") return "unknown";
    return token;
  }

  function colorFor(token) {
    let h = 0;
    for (let i = 0; i < token.length; i++) h = (h * 31 + token.charCodeAt(i)) >>> 0;
    return `hsl(${h % 360} 62% 84%)`;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const key in attrs) {
      if (attrs[key] == null) continue;
      node.setAttribute(key, attrs[key]);
    }
    return node;
  }

  function renderBars(container, items, onChoose) {
    const bars = document.createElement("div");
    bars.className = "bars";
    for (const item of items) {
      const row = document.createElement("div");
      row.className = "bar";
      row.title = `${tokenLabel(item.token)} — ${(item.p * 100).toFixed(2)}%`;
      if (onChoose) row.addEventListener("click", () => onChoose(item));

      const label = document.createElement("span");
      label.className = "label";
      label.textContent = tokenLabel(item.token);
      const track = document.createElement("span");
      track.className = "track";
      const fill = document.createElement("span");
      fill.className = "fill";
      fill.style.width = `${Math.max(0.5, item.p * 100)}%`;
      fill.style.background = item.id === EOS_ID ? "#b8bcc4" : colorFor(item.token);
      track.appendChild(fill);
      const pct = document.createElement("span");
      pct.className = "pct";
      pct.textContent = `${(item.p * 100).toFixed(1)}%`;
      row.append(label, track, pct);
      bars.appendChild(row);
    }
    container.replaceChildren(bars);
  }

  /* Squarified treemap: area proportional to probability. */
  function worstAspect(row, rowSum, remaining, side, other) {
    const thickness = (rowSum / remaining) * other;
    let worst = 0;
    for (const item of row) {
      const along = (item.p / rowSum) * side;
      worst = Math.max(worst, thickness / along, along / thickness);
    }
    return worst;
  }

  function squarify(items, x, y, width, height) {
    const sorted = items.slice().sort((a, b) => b.p - a.p);
    const rects = [];
    let rx = x, ry = y, rw = width, rh = height;
    let index = 0;
    let remaining = sorted.reduce((sum, item) => sum + item.p, 0);
    while (index < sorted.length) {
      const vertical = rw >= rh;
      const side = vertical ? rh : rw;
      const other = vertical ? rw : rh;
      let row = [sorted[index]];
      let rowSum = sorted[index].p;
      let best = worstAspect(row, rowSum, remaining, side, other);
      index++;
      while (index < sorted.length) {
        const candidate = worstAspect(
          row.concat([sorted[index]]),
          rowSum + sorted[index].p,
          remaining,
          side,
          other
        );
        if (candidate > best) break;
        row.push(sorted[index]);
        rowSum += sorted[index].p;
        best = candidate;
        index++;
      }
      const fraction = rowSum / remaining;
      remaining -= rowSum;
      if (vertical) {
        const stripWidth = fraction * rw;
        let cy = ry;
        for (const item of row) {
          const heightItem = (item.p / rowSum) * rh;
          rects.push({ item, x: rx, y: cy, w: stripWidth, h: heightItem });
          cy += heightItem;
        }
        rx += stripWidth;
        rw -= stripWidth;
      } else {
        const stripHeight = fraction * rh;
        let cx = rx;
        for (const item of row) {
          const widthItem = (item.p / rowSum) * rw;
          rects.push({ item, x: cx, y: ry, w: widthItem, h: stripHeight });
          cx += widthItem;
        }
        ry += stripHeight;
        rh -= stripHeight;
      }
    }
    return rects;
  }

  const TREEMAP_WIDTH = 900;
  const TREEMAP_HEIGHT = 244;
  const TREEMAP_FONT = 13;
  const LABEL_CHARS = 3;

  /* The probability below which a tile cannot carry a label: three characters need about
   * 0.62 of their font size per character in width, and one line of it in height. */
  function tileFloor() {
    const labelWidth = 0.62 * TREEMAP_FONT * LABEL_CHARS + 4;
    const labelHeight = TREEMAP_FONT + 4;
    return (labelWidth * labelHeight) / (TREEMAP_WIDTH * TREEMAP_HEIGHT);
  }

  /* How many of the ranked items can be drawn as tiles the reader could read. */
  function labelableCount(items) {
    const floor = tileFloor();
    let count = 0;
    for (const item of items) {
      if (item.p < floor) break;
      count += 1;
    }
    return Math.max(2, count);
  }

  function tileFont(rect, label) {
    return Math.min(rect.h * 0.34, rect.w / (label.length * 0.62 + 1), TREEMAP_FONT);
  }

  /* The layout for the k most likely items plus one tile for the tail. */
  function layout(items, count, settings) {
    const shown = items.slice(0, count);
    const rest = 1 - shown.reduce((sum, item) => sum + item.p, 0);
    if (rest > 0.0005) {
      // The tail names itself: how many candidates it holds, not just "everything else".
      const left = settings.candidates ? settings.candidates - count : null;
      const unit = settings.unit || "tokens";
      shown.push({
        id: null,
        token: left ? `${left.toLocaleString()} more ${unit}` : "everything else",
        p: rest,
        residual: true,
      });
    }
    return squarify(shown, 0, 0, TREEMAP_WIDTH, TREEMAP_HEIGHT);
  }

  function renderTreemap(container, items, onChoose, options) {
    const settings = options || {};
    // Start from the probability a tile needs to hold a label, then let the real layout
    // correct it: a threshold cannot know how thin squarify will make a tile.
    let count = Math.max(2, labelableCount(items));
    let rects = layout(items, count, settings);
    for (let attempt = 0; attempt < 8 && count > 2; attempt += 1) {
      const unreadable = rects.filter(
        (rect) => !rect.item.residual && tileFont(rect, tokenLabel(rect.item.token)) < 10
      ).length;
      if (!unreadable) break;
      count = Math.max(2, count - unreadable);
      rects = layout(items, count, settings);
    }

    const width = TREEMAP_WIDTH;
    const height = TREEMAP_HEIGHT;
    const svg = svgEl("svg", {
      class: "treemap",
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": "Next-token probability treemap",
    });
    let residualLabelled = false;
    for (const rect of rects) {
      const item = rect.item;
      const group = svgEl("g", { class: "cell" });
      if (onChoose && !item.residual) group.style.cursor = "pointer";
      if (onChoose) group.addEventListener("click", () => onChoose(item));

      const fill =
        item.residual ? "#e9eaec" : item.id === EOS_ID ? "#c8ccd4" : colorFor(item.token);
      const shape = svgEl("rect", {
        x: rect.x, y: rect.y, width: rect.w, height: rect.h,
        fill, stroke: "#fff", "stroke-width": 2,
      });
      group.appendChild(shape);

      const label = tokenLabel(item.token);
      const fontSize = tileFont(rect, label);
      if (fontSize >= (item.residual ? 8 : 10)) {
        const text = svgEl("text", {
          x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 + fontSize * 0.35,
          "text-anchor": "middle", "font-size": fontSize, fill: "#222",
          "pointer-events": "none",
        });
        text.textContent = label;
        group.appendChild(text);
        if (item.residual) residualLabelled = true;
      }
      const title = svgEl("title", {});
      title.textContent = `${label} — ${(item.p * 100).toFixed(1)}%`;
      group.appendChild(title);
      svg.appendChild(group);
    }
    // The grey tile can be a sliver, too narrow to carry its count. Then the count is said
    // under the picture instead, so it is never lost.
    const shownMass = items
      .slice(0, count)
      .reduce((sum, item) => sum + item.p, 0);
    const rest = 1 - shownMass;
    if (rest > 0.0005 && !residualLabelled) {
      const left = settings.candidates ? settings.candidates - count : null;
      const unit = settings.unit || "tokens";
      const caption = document.createElement("p");
      caption.className = "caption";
      caption.textContent = left
        ? `${left.toLocaleString()} more ${unit} share ${(rest * 100).toFixed(1)}% of the board.`
        : `the rest shares ${(rest * 100).toFixed(1)}% of the board.`;
      container.replaceChildren(svg, caption);
      return;
    }
    container.replaceChildren(svg);
  }

  return { tokenLabel, renderBars, renderTreemap };
})();
