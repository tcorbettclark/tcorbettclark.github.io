/* The training-loss chart: both curves, the runnable checkpoints, and a selector.
 *
 * `render(container, {snapshots, history, selected, onSelect, caption})` draws it. With an
 * `onSelect` the checkpoint columns are buttons and a click selects one; without it the
 * chart is a reading, and columns only report their losses on hover.
 */
"use strict";

window.LossChart = (function () {
  function niceStep(raw) {
    if (!(raw > 0)) return 1;
    const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
    const scaled = raw / magnitude;
    const pick = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;
    return pick * magnitude;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const key in attrs) {
      if (attrs[key] == null) continue;
      node.setAttribute(key, attrs[key]);
    }
    return node;
  }

  function render(container, options) {
    const snapshots = options.snapshots;
    const selected = options.selected ?? snapshots.length - 1;
    const onSelect = options.onSelect ?? null;
    const history = (options.history || []).filter(
      (row) => row.loss != null && row.val_loss != null
    );
    // The curve is every logged epoch; without history, it is the checkpoints alone.
    const points = history.length
      ? history
      : snapshots
          .filter((s) => s.loss != null && s.val_loss != null)
          .map((s) => ({ epoch: s.epoch, loss: s.loss, val_loss: s.val_loss }));
    if (!points.length) {
      container.replaceChildren();
      return;
    }

    const width = 900;
    const height = 280;
    const pad = { top: 22, right: 16, bottom: 32, left: 48 };
    const plotWidth = width - pad.left - pad.right;
    const plotHeight = height - pad.top - pad.bottom;
    const lastEpoch = Math.max(
      ...snapshots.map((s) => s.epoch), ...points.map((p) => p.epoch), 1
    );
    // The random model's loss is the vocabulary size in nats, far above the range the
    // trained epochs occupy, so the axis spans the data rather than starting at zero.
    const losses = points.flatMap((p) => [p.loss, p.val_loss]);
    const lowest = Math.min(...losses);
    const highest = Math.max(...losses);
    const span = highest - lowest || 1;
    const yLow = Math.max(0, lowest - span * 0.08);
    const yHigh = highest + span * 0.08;
    const xOf = (epoch) => pad.left + (epoch / lastEpoch) * plotWidth;
    const yOf = (loss) => pad.top + (1 - (loss - yLow) / (yHigh - yLow)) * plotHeight;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "group",
      "aria-label": "Training and validation loss at the saved checkpoints",
    });

    const step = niceStep((yHigh - yLow) / 4);
    const digits = step >= 1 ? 1 : step >= 0.1 ? 2 : 3;
    for (let loss = Math.ceil(yLow / step) * step; loss <= yHigh + step * 1e-6; loss += step) {
      const y = yOf(loss);
      svg.appendChild(svgEl("line", {
        x1: pad.left, x2: width - pad.right, y1: y, y2: y,
        stroke: "#eceef2", "stroke-width": 1,
      }));
      const tick = svgEl("text", {
        x: pad.left - 8, y: y + 4, "text-anchor": "end", "font-size": 11, fill: "#777",
      });
      tick.textContent = loss.toFixed(digits);
      svg.appendChild(tick);
    }

    // One column per checkpoint, widening to the midpoint either side.
    const epochs = snapshots.map((s) => s.epoch);
    const bands = epochs.map((epoch, i) => {
      const left = i === 0 ? pad.left - 8 : (xOf(epochs[i - 1]) + xOf(epoch)) / 2;
      const right = i === epochs.length - 1
        ? width - pad.right
        : (xOf(epoch) + xOf(epochs[i + 1])) / 2;
      return [left, right];
    });

    const series = [
      { name: "train loss", stroke: "#1f6feb", dash: null, pick: (s) => s.loss },
      { name: "validation loss", stroke: "#d1495b", dash: "5 4", pick: (s) => s.val_loss },
    ];
    for (const line of series) {
      svg.appendChild(svgEl("polyline", {
        points: points.map((p) => `${xOf(p.epoch)},${yOf(line.pick(p))}`).join(" "),
        fill: "none", stroke: line.stroke, "stroke-width": 2,
        "stroke-dasharray": line.dash, "stroke-linejoin": "round",
      }));
      for (const p of points) {
        svg.appendChild(svgEl("circle", {
          cx: xOf(p.epoch), cy: yOf(line.pick(p)), r: 3,
          fill: line.stroke, "pointer-events": "none",
        }));
      }
    }

    // A hover readout above the plot, so the pointer names what it would select.
    const readout = svgEl("text", { x: pad.left, y: 14, "font-size": 11, fill: "#555" });
    svg.appendChild(readout);

    const hasLoss = (snapshot) => snapshot.loss != null && snapshot.val_loss != null;

    // The saved checkpoints are the runnable points: hollow, filled when selected.
    // Guides go in first so they sit behind every marker.
    const markers = snapshots.map((snapshot) => {
      if (!hasLoss(snapshot)) return null;
      const guide = svgEl("line", {
        x1: xOf(snapshot.epoch), x2: xOf(snapshot.epoch),
        y1: pad.top, y2: pad.top + plotHeight,
        stroke: "rgba(31,111,235,.45)", "stroke-width": 1,
        "stroke-dasharray": "3 3", display: "none", "pointer-events": "none",
      });
      svg.appendChild(guide);
      return { guide, circles: [] };
    });
    snapshots.forEach((snapshot, index) => {
      const handle = markers[index];
      if (!handle) return;
      for (const line of series) {
        const circle = svgEl("circle", {
          cx: xOf(snapshot.epoch), cy: yOf(line.pick(snapshot)), "pointer-events": "none",
        });
        svg.appendChild(circle);
        handle.circles.push(circle);
      }
    });

    let hovered = null;

    function paint() {
      snapshots.forEach((snapshot, index) => {
        const handle = markers[index];
        if (!handle) return;
        const isSelected = index === selected;
        const isHovered = index === hovered;
        handle.guide.setAttribute("display", isHovered && !isSelected ? "inline" : "none");
        handle.circles.forEach((circle, i) => {
          circle.setAttribute("r", isSelected ? 5.5 : isHovered ? 6.5 : 4.5);
          circle.setAttribute("fill", isSelected ? series[i].stroke : "#fff");
          circle.setAttribute("stroke", isSelected ? "#fff" : series[i].stroke);
          circle.setAttribute("stroke-width", isHovered && !isSelected ? 2.5 : 2);
        });
      });
      const shown = snapshots[hovered ?? selected];
      readout.textContent = hasLoss(shown)
        ? `Epoch ${shown.epoch} · train ${shown.loss.toFixed(2)}`
          + ` · validation ${shown.val_loss.toFixed(2)}`
          + (onSelect && hovered != null && hovered !== selected ? " · Click to select." : ".")
        : `Epoch ${shown.epoch} · loss not measured.`;
    }

    snapshots.forEach((snapshot, index) => {
      const tick = svgEl("text", {
        x: xOf(snapshot.epoch), y: height - 12, "text-anchor": "middle",
        "font-size": 11, fill: index === selected ? "#1f6feb" : "#777",
        "font-weight": index === selected ? 600 : 400,
      });
      tick.textContent = snapshot.epoch === 0 ? "0 random" : `${snapshot.epoch}`;
      svg.appendChild(tick);

      const [left, right] = bands[index];
      const detail = hasLoss(snapshot)
        ? `train ${snapshot.loss.toFixed(2)}, validation ${snapshot.val_loss.toFixed(2)}`
        : "loss not measured";
      const band = svgEl("rect", {
        class: "band",
        x: left, y: pad.top, width: Math.max(14, right - left), height: plotHeight,
        fill: "transparent",
        tabindex: onSelect ? 0 : null,
        role: onSelect ? "button" : null,
        "aria-pressed": onSelect ? (index === selected ? "true" : "false") : null,
        "aria-label": `epoch ${snapshot.epoch}: ${detail}`,
      });
      // Hover, and focus where the column is a button, show the same guide.
      band.addEventListener("mouseenter", () => { hovered = index; paint(); });
      if (onSelect) {
        band.addEventListener("focus", () => { hovered = index; paint(); });
        band.addEventListener("blur", () => { hovered = null; paint(); });
        band.addEventListener("click", () => onSelect(index));
        band.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect(index);
          }
        });
      }
      const title = svgEl("title", {});
      title.textContent = `epoch ${snapshot.epoch} — ${detail}`;
      band.appendChild(title);
      svg.appendChild(band);
    });

    svg.addEventListener("mouseleave", () => { hovered = null; paint(); });
    paint();

    series.forEach((line, i) => {
      const x0 = width - pad.right - 262 + i * 142;
      svg.appendChild(svgEl("line", {
        x1: x0, x2: x0 + 22, y1: 11, y2: 11, stroke: line.stroke,
        "stroke-width": 2, "stroke-dasharray": line.dash,
      }));
      const label = svgEl("text", { x: x0 + 28, y: 15, "font-size": 11, fill: "#555" });
      label.textContent = line.name;
      svg.appendChild(label);
    });

    const caption = document.createElement("p");
    caption.className = "caption";
    caption.textContent = options.caption || "";
    container.replaceChildren(svg, caption);
  }

  return { render };
})();
