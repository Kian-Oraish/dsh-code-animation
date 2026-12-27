// 示例 ex-001：P-light-sweep-guide（环绕推近 + 扫光引导 + 3% 过冲）
export function updateLightSweepShot(localT, duration, state) {
  const u = Math.max(0, Math.min(1, localT / Math.max(0.001, duration)));
  const expo = u === 1 ? 1 : 1 - Math.pow(2, -10 * u);
  const p = expo + Math.sin(u * Math.PI) * 0.03 * u;
  state.camera.fov = 35;
  state.camera.pos = [
    1.25 + (0.35 - 1.25) * p,
    0.22 + (0.14 - 0.22) * p,
    3.2 + (2.55 - 3.2) * p,
  ];
  state.lightSweep.x = -1.2 + (0.72 + 1.2) * p;
  return state;
}
