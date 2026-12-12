// Exact continuous-time critically-damped spring step.
// Frame-rate independent: identical motion at 30Hz, 144Hz or 560Hz.
export function stepSpring(state, target, omega, dt) {
  const e = Math.exp(-omega * dt);
  const d = state.x - target;
  const temp = (state.v + omega * d) * dt;
  state.v = (state.v - omega * temp) * e;
  state.x = target + (d + temp) * e;
  return state.x;
}
