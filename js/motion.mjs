export function createMotion() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const active = new Set();
  const reducedListeners = new Set();

  function animate(node, keyframes, options = {}, group) {
    if (reduced.matches) return null;
    const controls = Motion.animate(node, keyframes, {
      duration: .36, ease: [.2, .8, .2, 1], ...options
    });
    let settle;
    const finished = new Promise(resolve => { settle = resolve; });
    const animation = {
      node,
      finished,
      cancel() {
        controls.cancel();
        cleanup();
      }
    };
    function cleanup() {
      active.delete(animation);
      group?.delete(animation);
      settle();
    }
    active.add(animation);
    group?.add(animation);
    controls.finished.then(cleanup, cleanup);
    return animation;
  }

  function cancel(group) {
    for (const animation of [...group]) animation.cancel();
  }

  function cancelElement(node) {
    for (const animation of [...active]) {
      if (animation.node === node) animation.cancel();
    }
  }

  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    cancel(active);
    for (const listener of reducedListeners) listener();
  });

  return {
    animate, cancel, cancelElement,
    get reduced() { return reduced.matches; },
    get finePointer() { return finePointer.matches; },
    onReduce(listener) { reducedListeners.add(listener); }
  };
}
