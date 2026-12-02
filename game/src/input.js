// Lantern Drift — keyboard and mouse input. The game reads this one
// object every frame: held keys, the mouse position in canvas pixels,
// and a dash flag the game consumes.

export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    mx: 480,
    my: 320,
    mouseActive: false,
    dashQueued: false,
    pressed: new Set(),   // keys pressed since the last frame (edge events)
  };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      input.keys.add(key);
      input.pressed.add(key);
      if (key === ' ') input.dashQueued = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(event);
    input.mx = pos.x;
    input.my = pos.y;
    input.mouseActive = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const pos = canvasPos(event);
    input.mx = pos.x;
    input.my = pos.y;
    input.mouseActive = true;
    input.dashQueued = true;
    input.pressed.add('click');
  });

  return input;
}
