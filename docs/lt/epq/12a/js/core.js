/* ========================= CORE (pure math) ========================= */
/** Mean grey level of each rect in each tile of a spritesheet.
 *  gray: Float64Array (sheetW*sheetH), rects: [[x0,y0,x1,y1],...] inclusive. */
function rectFeats(gray, sheetW, n, cols, size, rects) {
  const X = rects.map(() => new Float64Array(n));
  for (let k = 0; k < n; k++) {
    const bx = (k % cols) * size, by = Math.floor(k / cols) * size;
    for (let f = 0; f < rects.length; f++) {
      const [x0, y0, x1, y1] = rects[f];
      let s = 0;
      for (let y = y0; y <= y1; y++) {
        const rowOff = (by + y) * sheetW + bx;
        for (let x = x0; x <= x1; x++) s += gray[rowOff + x];
      }
      X[f][k] = s / ((x1 - x0 + 1) * (y1 - y0 + 1));
    }
  }
  return X;
}

/** One gradient-descent iteration on 0.5*sum((t - sigmoid(w'x))^2), updating w
 *  in place. X: array of nf rows. Returns the pre-update sse. */
function sigmoidStep(X, t, eta, w) {
  const nf = X.length, n = t.length;
  const grad = new Float64Array(nf + 1);
  let sse = 0;
  for (let k = 0; k < n; k++) {
    let a = w[nf];
    for (let f = 0; f < nf; f++) a += w[f] * X[f][k];
    const q = 1 / (1 + Math.exp(-a));
    const delta = t[k] - q;
    sse += 0.5 * delta * delta;
    const deda = delta * q * (1 - q);
    for (let f = 0; f < nf; f++) grad[f] -= X[f][k] * deda;
    grad[nf] -= deda;
  }
  for (let i = 0; i <= nf; i++) w[i] -= eta * grad[i];
  return sse;
}

/** Half-sum-of-squares error of w on (X, t). Does not modify w. */
function sigmoidSSE(X, t, w) {
  const nf = X.length, n = t.length;
  let sse = 0;
  for (let k = 0; k < n; k++) {
    let a = w[nf];
    for (let f = 0; f < nf; f++) a += w[f] * X[f][k];
    const q = 1 / (1 + Math.exp(-a));
    const delta = t[k] - q;
    sse += 0.5 * delta * delta;
  }
  return sse;
}

/** Threshold the linear discriminant at zero. Returns Uint8Array of 0/1. */
function classify(X, w) {
  const nf = X.length, n = X[0].length, q = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    let a = w[nf];
    for (let f = 0; f < nf; f++) a += w[f] * X[f][k];
    q[k] = a > 0 ? 1 : 0;
  }
  return q;
}

/** conf[i][j] = count(true class i, predicted j). */
function confusion(C, q) {
  const m = [[0, 0], [0, 0]];
  for (let k = 0; k < C.length; k++) m[C[k]][q[k]]++;
  return m;
}

/* =============== END CORE =============== */
