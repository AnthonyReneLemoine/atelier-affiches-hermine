export const isA3 = state => ['spectacle-a3','rendezvous-a3'].includes(state.kind);
export const a3Scale = 297 / 400;
// Keep text/logo proportions; remove the height difference from the photo area.
export const a3Shift = 600 - 420 / a3Scale;
export const posterWidth = state => state.kind === 'expo' ? 200 : isA3(state) ? 297 : 400;
export const posterHeight = state => isA3(state) ? 420 : 600;
export const spectaclePhotoHeight = state => state.title.includes('\n') ? (state.subtitle?.trim() ? 350 : 372) : (state.subtitle?.trim() ? 380 : 412);
export const rendezvousPhotoHeight = state => state.subtitle?.trim() ? 246 : 268;
export const toA3Ops = ops => ops.map(([command, ...values]) => [command, ...values.map((value, index) => (value - (index % 2 ? a3Shift : 0)) * a3Scale)]);
export const outsideBox = state => isA3(state)
  ? {x: 10 * a3Scale, y: (spectaclePhotoHeight(state) - 82 - a3Shift) * a3Scale, w: 140 * a3Scale, h: 50 * a3Scale}
  : {x: 10, y: spectaclePhotoHeight(state) - 82, w: 140, h: 50};
