// The stars that every place gives. To add one, add an entry.
//
//   id      saved with the player's progress, so don't change it later
//   earned  gets how much of each group the job had (`total`) and still has (`left`). The
//           groups are ordinary (stains), tough (stains that need an upgrade) and trash.
const allGone = (group) => ({ total, left }) => total[group] > 0 && left[group] === 0;

export const STARS = [
  { id: 'spotless', name: 'Spotless', about: 'Clean every ordinary stain', earned: allGone('ordinary') },
  { id: 'litter-free', name: 'Litter-free', about: 'Bin every piece of trash', earned: allGone('trash') },
  { id: 'deep-clean', name: 'Deep clean', about: 'Clean every tough stain', earned: allGone('tough') },
];
