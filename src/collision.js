// Moves a round player through a level of axis-aligned boxes. Each axis is resolved
// on its own, so walking into a wall at an angle slides along it.
const hits = (x, z, radius, box) =>
  x > box.minX - radius && x < box.maxX + radius && z > box.minZ - radius && z < box.maxZ + radius;

export function moveWithCollisions(position, dx, dz, radius, boxes) {
  let { x, z } = position;
  if (!boxes.some((box) => hits(x + dx, z, radius, box))) x += dx;
  if (!boxes.some((box) => hits(x, z + dz, radius, box))) z += dz;
  return { x, z };
}
