// Spinner centrado mientras se espera (el mismo funcionamiento que en Estat Ascensors, ShitDown y Pincha2).
// Solo aparece si la espera dura más de un cuarto de segundo (para que no parpadee). Con varias esperas a la vez,
// un solo spinner (con contador). Por seguridad, a los 20 s se quita solo.
let count = 0;
let showTimer: ReturnType<typeof setTimeout> | undefined;
let guardTimer: ReturnType<typeof setTimeout> | undefined;
let box: HTMLElement | null = null;
let label: HTMLElement | null = null;

function ensure() {
  if (box) return;
  box = document.createElement("div");
  box.className = "loader";
  box.setAttribute("role", "status");
  box.setAttribute("aria-live", "polite");
  box.hidden = true;
  const spin = document.createElement("span");
  spin.className = "loader-spin";
  spin.setAttribute("aria-hidden", "true");
  label = document.createElement("span");
  label.className = "loader-text";
  box.append(spin, label);
  document.body.append(box);
}

function reset() {
  count = 0;
  clearTimeout(showTimer);
  clearTimeout(guardTimer);
  if (box) box.hidden = true;
}

export const loader = {
  show(text = "") {
    ensure();
    count++;
    if (label) label.textContent = text;
    if (count !== 1) return;
    showTimer = setTimeout(() => { if (box) box.hidden = false; }, 250);
    guardTimer = setTimeout(reset, 20000);
  },
  hide() {
    count = Math.max(0, count - 1);
    if (!count) reset();
  },
};
