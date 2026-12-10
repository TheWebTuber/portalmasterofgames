// Draw a spinning icosahedron that settles on a result supplied by combat.
(() => {
  const phi = (1 + Math.sqrt(5)) / 2;
  const vertices = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ];
  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u];
  const unit = vector => vector.map(value => value / Math.hypot(...vector));
  const normal = (a, b, c) => unit(cross(b.map((v, i) => v - a[i]), c.map((v, i) => v - a[i])));

  FSI.animateD20 = (canvas, result, duration) => {
    const context = canvas.getContext?.("2d");
    if (!context) return null;

    const [a, b, c] = faces[result - 1].map(index => vertices[index]);
    // At rest the selected face points at the viewer with one vertex up.
    const forward = normal(a, b, c);
    const right = unit(cross(a, forward));
    const up = cross(forward, right);
    const restingDie = vertices.map(vertex => [dot(vertex, right), dot(vertex, up), dot(vertex, forward)]);
    const size = 136;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * scale;
    canvas.height = size * scale;
    context.scale(scale, scale);

    function draw(progress) {
      const remaining = (1 - progress) ** 2;
      const angleX = remaining * Math.PI * 4;
      const angleY = remaining * Math.PI * 5;
      const cx = Math.cos(angleX), sx = Math.sin(angleX);
      const cy = Math.cos(angleY), sy = Math.sin(angleY);
      const die = restingDie.map(([x, y, z]) => {
        const depth = y * sx + z * cx;
        return [x * cy + depth * sy, y * cx - z * sx, -x * sy + depth * cy];
      });
      const offsetX = (2 * progress - 1) * 23 * (1 - progress);
      const lift = Math.abs(Math.sin(progress * Math.PI * 3)) * remaining * 21;
      const points = die.map(([x, y, z]) => {
        const zoom = 24 * 7 / (7 - z);
        return [size / 2 + offsetX + x * zoom, 66 - lift - y * zoom];
      });

      context.clearRect(0, 0, size, size);
      context.fillStyle = "#08050b99";
      context.beginPath();
      context.ellipse(size / 2 + offsetX, 118, 38 - lift / 2, 9, 0, 0, Math.PI * 2);
      context.fill();

      faces.forEach((face, index) => {
        const [i, j, k] = face;
        const [x, y, z] = normal(die[i], die[j], die[k]);
        if (7 * z <= dot(die[i], [x, y, z])) return;
        const light = 31 + Math.max(0, -0.3 * x + 0.55 * y + 0.72 * z) * 31;
        context.fillStyle = `hsl(268, 32%, ${light}%)`;
        context.strokeStyle = "#e4c990";
        context.lineWidth = 0.8;
        context.beginPath();
        context.moveTo(...points[i]);
        context.lineTo(...points[j]);
        context.lineTo(...points[k]);
        context.closePath();
        context.fill();
        context.stroke();

        if (z < 0.33) return;
        const centerX = (points[i][0] + points[j][0] + points[k][0]) / 3;
        const centerY = (points[i][1] + points[j][1] + points[k][1]) / 3;
        context.font = `bold ${Math.round(10 + 15 * z)}px Georgia`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = "#fff0cc";
        context.fillText(String(index + 1), centerX, centerY);
      });
    }

    let frame;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      draw(progress);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    draw(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  };
})();
