function mountOlive({ stage, svg, read }, value) {
  const { Cam, clamp, fit, proj, mk, pointer, register, spring, stepS, disposer } = HL;
  const bag = disposer();
  const camera = Cam(45, .5, 1.65);
  fit(camera, [[-58, 65, 0], [52, -40, 35], [35, -63, 95]], 194, 164);
  const project = proj(camera);
  const bend = spring(0);
  let strength = value;
  let previous;

  const group = mk("g", {}, svg);
  const stem = mk("path", { class: "sil nf" }, group);
  const leaves = [
    { base: [-24, 35, 18], tip: [-42, -4, 35], side: -1 },
    { base: [-12, 21, 29], tip: [23, 40, 51], side: 1 },
    { base: [1, 6, 43], tip: [-21, -28, 57], side: -1 },
    { base: [12, -9, 54], tip: [50, 0, 76], side: 1 },
    { base: [24, -23, 68], tip: [13, -60, 86], side: -1 },
    { base: [33, -36, 79], tip: [49, -58, 101], side: 1 },
  ].map((leaf, index) => ({
    ...leaf,
    outline: mk("path", { class: index === 5 ? "sil nf hi" : "sil nf" }, group),
    vein: mk("path", { class: "lo nf" }, group),
  }));

  function draw() {
    const point = ([x, y, z]) => project(x + bend.x * (z / 100) ** 2, y, z);
    const at = (xyz) => point(xyz).map(n => n.toFixed(2)).join(" ");
    stem.setAttribute("d", "M" + at([-54, 68, 0]) + " C" + at([-22, 38, 15]) + " " + at([12, -7, 45]) + " " + at([39, -45, 89]));
    for (const { base, tip, side, outline, vein } of leaves) {
      const [x,y,z] = base;
      const [a,b,c] = tip;
      const mid = [(x+a)/2, (y+b)/2, (z+c)/2];
      const upper = [mid[0], mid[1], mid[2]+10+side];
      const lower = [mid[0], mid[1], mid[2]-8];
      outline.setAttribute("d", "M" + at(base) + " Q" + at(upper) + " " + at(tip) + " Q" + at(lower) + " " + at(base) + " Z");
      vein.setAttribute("d", "M" + at(base) + " Q" + at([mid[0],mid[1],mid[2]+2]) + " " + at(tip));
    }
  }

  const motion = register(stage, (dt) => {
    const moving = stepS(bend, dt);
    if (previous !== bend.x) {
      previous = bend.x;
      draw();
    }
    return moving;
  });
  const move = ([x]) => {
    bend.t = clamp((x-200)/125, -1, 1) * strength;
    read.textContent = "شاخه";
    motion.wake();
  };
  bag.add(pointer(stage, {
    move,
    leave() { bend.t = 0; read.textContent = "آرام"; motion.wake(); },
  }));
  bag.add(() => motion.unregister());
  bag.add(() => group.remove());
  draw();
  return { set(next) { strength = next; }, destroy: bag.dispose };
}

hairline({
  name: "olive-sprig",
  means: "An olive sprig gently bends toward the pointer.",
  rules: [1, 3, 4, 5, 7, 8, 10],
  range: [4, 10, 15],
  tour: [[98, 211], [203, 164], [296, 101], null],
  mount: mountOlive,
});
