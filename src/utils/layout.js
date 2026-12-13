// There is just one saved coordinate system. On narrow screens, turn the
// diagram top-to-bottom and leave space for fingers between the cards.
export const WIDTH = 216
export const HEIGHT = 132

export function displayPosition({ x, y }, vertical) {
  return vertical ? { x: y * 0.76, y: x * 0.69 } : { x, y }
}

export function savedPosition({ x, y }, vertical) {
  return vertical ? { x: Math.round(y / 0.69), y: Math.round(x / 0.76) }
    : { x: Math.round(x), y: Math.round(y) }
}

export function findSpace(nodes, preferred, vertical) {
  const base = displayPosition(preferred, vertical)
  const positions = nodes.map(n => displayPosition(n.position, vertical))
  // Look above, below and to the sides before expanding the search.
  for (let ring = 0; ring <= nodes.length + 1; ring++) {
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const x = base.x + ring * dx * (WIDTH + 48)
      const y = base.y + ring * dy * (HEIGHT + 48)
      if (!positions.some(p => Math.abs(p.x - x) < WIDTH + 12 && Math.abs(p.y - y) < HEIGHT + 12)) {
        return savedPosition({ x, y }, vertical)
      }
    }
  }
}

export function fitViewport(nodes, width, height, vertical) {
  const positions = nodes.length ? nodes.map(n => displayPosition(n.position, vertical)) : [{ x: 0, y: 0 }]
  const left = Math.min(...positions.map(p => p.x))
  const right = Math.max(...positions.map(p => p.x)) + WIDTH
  const top = Math.min(...positions.map(p => p.y))
  const bottom = Math.max(...positions.map(p => p.y)) + HEIGHT
  const reserved = vertical ? 68 : 52
  const zoom = Math.max(0.12, Math.min(vertical ? 1 : 1.1,
    (width - (vertical ? 28 : 84)) / (right - left), (height - reserved - 44) / (bottom - top)))
  return {
    x: (width - (right + left) * zoom) / 2,
    y: (height - reserved - (bottom + top) * zoom) / 2,
    zoom,
  }
}
