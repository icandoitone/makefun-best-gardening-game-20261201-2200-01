// Keyboard and mouse: the gardener moves a cursor over the beds with the arrow
// keys or WASD, clicks (or presses Enter) to use the held tool, picks seeds and
// tools with number and letter keys, and ends the day with Space. The module
// only reports what happened; main.js decides what it means.
export const ACTION_NONE = 0;
export const ACTION_USE = 1 << 0;
export const ACTION_END_DAY = 1 << 1;
export const ACTION_PAUSE = 1 << 2;
export const ACTION_TOOL_CYCLE = 1 << 3;
export const ACTION_MUTE = 1 << 4;
export const ACTION_CLOSE = 1 << 5;

export function createInput(canvas) {
  const keys = new Set();
  let actions = ACTION_NONE;
  let pressedKey = null;
  let mouse = { x: -1, y: -1, inside: false };
  let clicked = null;
  let hoverPlot = null;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    pressedKey = event.key.toLowerCase();
    if (event.key === ' ') { actions |= ACTION_END_DAY; event.preventDefault(); }
    else if (event.key === 'Enter') actions |= ACTION_USE;
    else if (event.key === 'Escape' || event.key.toLowerCase() === 'p' && event.shiftKey) actions |= ACTION_PAUSE;
    else if (event.key === 'Tab') { actions |= ACTION_TOOL_CYCLE; event.preventDefault(); }
    else if (event.key.toLowerCase() === 'm') actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', (event) => {
    mouse = { ...toCanvas(event), inside: true };
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const point = toCanvas(event);
    clicked = point;
    mouse = { ...point, inside: true };
  });

  return {
    /** One-shot actions since the last call, then cleared. */
    takeActions() {
      const taken = actions;
      actions = ACTION_NONE;
      return taken;
    },
    /** The most recent key pressed since the last call, then cleared. */
    takeKey() {
      const key = pressedKey;
      pressedKey = null;
      return key;
    },
    /** The most recent click point since the last call, then cleared. */
    takeClick() {
      const point = clicked;
      clicked = null;
      return point;
    },
    mouse() { return mouse; },
    cursor() { return hoverPlot; },
    setCursor(plot) { hoverPlot = plot; },
    direction() {
      let dx = 0;
      let dy = 0;
      if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
      if (keys.has('arrowright') || keys.has('d')) dx += 1;
      if (keys.has('arrowup') || keys.has('w')) dy -= 1;
      if (keys.has('arrowdown') || keys.has('s')) dy += 1;
      return { dx, dy };
    },
  };
}
