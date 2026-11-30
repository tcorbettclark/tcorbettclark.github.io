/* Navigation for the example-project tour.
 *
 * The slides are in the document; this script shows one at a time, keeps the
 * address bar in step (#p1 ... #p6), and wires the keyboard and the footer
 * buttons. It has no dependencies and does nothing clever.
 */
(function () {
  "use strict";

  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  if (!slides.length) return;

  var deck = document.getElementById("deck");
  var dotsBox = document.getElementById("dots");
  var status = document.getElementById("status");
  var prevBtn = document.querySelector("[data-prev]");
  var nextBtn = document.querySelector("[data-next]");
  var current = 0;
  var dots = [];
  var challengeTimer = null;
  var reducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // One dot per slide, in order.
  slides.forEach(function (slide, i) {
    var dot = document.createElement("button");
    dot.type = "button";
    dot.className = "dot";
    dot.setAttribute("aria-label", "Go to slide " + (i + 1));
    dot.addEventListener("click", function () {
      show(i);
    });
    dotsBox.appendChild(dot);
    dots.push(dot);
  });

  function indexFromHash() {
    var id = window.location.hash.replace(/^#/, "");
    if (!id) return 0;
    for (var i = 0; i < slides.length; i += 1) {
      if (slides[i].id === id) return i;
    }
    return 0;
  }

  function show(n, updateHash) {
    current = Math.max(0, Math.min(slides.length - 1, n));

    if (challengeTimer) {
      clearTimeout(challengeTimer);
      challengeTimer = null;
    }
    var challenges = document.querySelectorAll(".challenge");
    for (var j = 0; j < challenges.length; j += 1) {
      challenges[j].classList.remove("is-shown");
    }

    slides.forEach(function (slide, i) {
      var on = i === current;
      slide.classList.toggle("is-active", on);
      slide.setAttribute("aria-hidden", on ? "false" : "true");
    });

    dots.forEach(function (dot, i) {
      dot.classList.toggle("is-active", i === current);
    });

    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === slides.length - 1;

    if (status) {
      var label = slides[current].getAttribute("data-title") || "Slide";
      status.textContent =
        "Slide " + (current + 1) + " of " + slides.length + ": " + label;
    }

    if (updateHash !== false) {
      // The document has a <base>, so a bare "#id" would resolve against the
      // directory (the index page) rather than this page. Build the address
      // from the current path so the URL stays on tour.html#p1 etc.
      var page = window.location.pathname + window.location.search;
      history.replaceState(null, "", page + "#" + slides[current].id);
    }

    var panel = slides[current].querySelector(".slide__text");
    if (panel) panel.scrollTop = 0;

    var activeChallenge = slides[current].querySelector(".challenge");
    if (activeChallenge) {
      if (reducedMotion) {
        activeChallenge.classList.add("is-shown");
      } else {
        challengeTimer = setTimeout(function () {
          activeChallenge.classList.add("is-shown");
        }, 650);
      }
    }
  }

  function step(delta) {
    show(current + delta);
  }

  if (prevBtn) prevBtn.addEventListener("click", function () { step(-1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { step(1); });

  document.addEventListener("keydown", function (e) {
    switch (e.key) {
      case "ArrowRight":
      case "PageDown":
      case " ":
        e.preventDefault();
        step(1);
        break;
      case "ArrowLeft":
      case "PageUp":
        e.preventDefault();
        step(-1);
        break;
      case "Home":
        e.preventDefault();
        show(0);
        break;
      case "End":
        e.preventDefault();
        show(slides.length - 1);
        break;
    }
  });

  window.addEventListener("hashchange", function () {
    show(indexFromHash(), false);
  });

  if (deck) deck.setAttribute("aria-roledescription", "slide deck");

  show(indexFromHash());
})();
