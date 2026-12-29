// The mess that was placed by hand. It is the same every time, and the only job with stars.
export const firstClean = {
  id: 'first-clean',
  name: 'First clean',
  givesStars: true,
  isOpen: () => true,
  createMess: ({ stains, litter }) => ({ stains, litter }),
};
