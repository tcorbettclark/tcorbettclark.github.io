/* Render the $...$/$$...$$ maths produced by awg's markdown filter.
 * KaTeX is loaded with defer in the page head, so it is ready by the time
 * DOMContentLoaded fires.
 */
document.addEventListener("DOMContentLoaded", () => {
  for (const node of document.getElementsByClassName("math")) {
    katex.render(node.textContent, node, {
      displayMode: node.classList.contains("block"), // otherwise inline
      throwOnError: false,
    });
  }
});
