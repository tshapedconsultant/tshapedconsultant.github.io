export function createVideoSlotQueue(max = 1) {
  let active = 0;
  const waiters = [];

  return function acquireVideoSlot() {
    return new Promise((resolve) => {
      const grant = () => {
        active += 1;
        let released = false;
        resolve(() => {
          if (released) return;
          released = true;
          active -= 1;
          const next = waiters.shift();
          if (next) next();
        });
      };
      if (active < max) grant();
      else waiters.push(grant);
    });
  };
}

export const acquireVideoSlot = createVideoSlotQueue(1);
