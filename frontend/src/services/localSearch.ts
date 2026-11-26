import type { Algo, Cell, MapData, Result } from '../types'

const DIRS: Cell[] = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const keyOf = (r: number, c: number) => `${r},${c}`
const manhattan = (a: Cell, b: Cell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])

function reconstructPath(parent: Map<string, Cell>, start: Cell, goal: Cell): Cell[] {
  const path: Cell[] = []
  let cur: Cell | undefined = goal
  while (cur) {
    path.push(cur)
    if (cur[0] === start[0] && cur[1] === start[1]) break
    cur = parent.get(keyOf(cur[0], cur[1]))
  }
  return path.reverse()
}

function neighbors(rows: number, cols: number, r: number, c: number, obs: Set<string>): Cell[] {
  const out: Cell[] = []
  for (const [dr, dc] of DIRS) {
    const nr = r + dr, nc = c + dc
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !obs.has(keyOf(nr, nc))) out.push([nr, nc])
  }
  return out
}

function runBfs(m: MapData, obs: Set<string>): Result {
  const t0 = performance.now()
  const q: Cell[] = [m.start]
  const visited = new Set([keyOf(m.start[0], m.start[1])])
  const parent = new Map<string, Cell>()
  const order: Cell[] = []
  const gValues: number[] = []
  const dist = new Map<string, number>([[keyOf(m.start[0], m.start[1]), 0]])
  let found = false

  while (q.length > 0) {
    const cur = q.shift()!
    const ck = keyOf(cur[0], cur[1])
    order.push(cur)
    gValues.push(dist.get(ck) ?? 0)
    if (cur[0] === m.goal[0] && cur[1] === m.goal[1]) { found = true; break }
    for (const nxt of neighbors(m.rows, m.cols, cur[0], cur[1], obs)) {
      const nk = keyOf(nxt[0], nxt[1])
      if (!visited.has(nk)) {
        visited.add(nk); parent.set(nk, cur); dist.set(nk, (dist.get(ck) ?? 0) + 1); q.push(nxt)
      }
    }
  }
  const path = found ? reconstructPath(parent, m.start, m.goal) : []
  return {
    algorithm: 'BFS', status: found ? 'found' : 'no_path', path,
    explored_cells: order, exploration_order: order,
    path_cost: found ? path.length - 1 : null, explored_count: order.length,
    execution_time_ms: Number((performance.now() - t0).toFixed(3)),
    g_values: gValues, h_values: null,
  }
}

function runDfs(m: MapData, obs: Set<string>): Result {
  const t0 = performance.now()
  const stack: Array<[Cell, number]> = [[m.start, 0]]
  const visited = new Set<string>()
  const parent = new Map<string, Cell>()
  const order: Cell[] = []
  const gValues: number[] = []
  let found = false

  while (stack.length > 0) {
    const [cur, depth] = stack.pop()!
    const ck = keyOf(cur[0], cur[1])
    if (visited.has(ck)) continue
    visited.add(ck); order.push(cur); gValues.push(depth)
    if (cur[0] === m.goal[0] && cur[1] === m.goal[1]) { found = true; break }
    const nbrs = neighbors(m.rows, m.cols, cur[0], cur[1], obs)
    for (let i = nbrs.length - 1; i >= 0; i--) {
      const nxt = nbrs[i], nk = keyOf(nxt[0], nxt[1])
      if (!visited.has(nk)) { if (!parent.has(nk)) parent.set(nk, cur); stack.push([nxt, depth + 1]) }
    }
  }
  const path = found ? reconstructPath(parent, m.start, m.goal) : []
  return {
    algorithm: 'DFS', status: found ? 'found' : 'no_path', path,
    explored_cells: order, exploration_order: order,
    path_cost: found ? path.length - 1 : null, explored_count: order.length,
    execution_time_ms: Number((performance.now() - t0).toFixed(3)),
    g_values: gValues, h_values: null,
  }
}

function runBestFirst(mode: 'astar' | 'greedy', m: MapData, obs: Set<string>): Result {
  const t0 = performance.now()
  const pq = [{ cell: m.start, g: 0, h: manhattan(m.start, m.goal), f: manhattan(m.start, m.goal), seq: 0 }]
  let seq = 1
  const bestG = new Map<string, number>([[keyOf(m.start[0], m.start[1]), 0]])
  const closed = new Set<string>()
  const parent = new Map<string, Cell>()
  const order: Cell[] = []
  const gValues: number[] = []
  const hValues: number[] = []
  let found = false

  while (pq.length > 0) {
    pq.sort((a, b) => (a.f !== b.f ? a.f - b.f : a.h !== b.h ? a.h - b.h : a.seq - b.seq))
    const cur = pq.shift()!
    const ck = keyOf(cur.cell[0], cur.cell[1])
    if (closed.has(ck)) continue
    closed.add(ck); order.push(cur.cell); gValues.push(cur.g); hValues.push(cur.h)
    if (cur.cell[0] === m.goal[0] && cur.cell[1] === m.goal[1]) { found = true; break }
    for (const nxt of neighbors(m.rows, m.cols, cur.cell[0], cur.cell[1], obs)) {
      const nk = keyOf(nxt[0], nxt[1])
      if (closed.has(nk)) continue
      const ng = cur.g + 1, nh = manhattan(nxt, m.goal), nf = mode === 'astar' ? ng + nh : nh
      if (!bestG.has(nk) || ng < bestG.get(nk)!) {
        bestG.set(nk, ng); parent.set(nk, cur.cell)
        pq.push({ cell: nxt, g: ng, h: nh, f: nf, seq: seq++ })
      }
    }
  }
  const path = found ? reconstructPath(parent, m.start, m.goal) : []
  return {
    algorithm: mode === 'astar' ? 'A*' : 'Greedy', status: found ? 'found' : 'no_path', path,
    explored_cells: order, exploration_order: order,
    path_cost: found ? path.length - 1 : null, explored_count: order.length,
    execution_time_ms: Number((performance.now() - t0).toFixed(3)),
    g_values: gValues, h_values: hValues,
  }
}

export function runLocalAlgo(algo: Algo, m: MapData): Result {
  const obs = new Set(m.obstacles.map(([r, c]) => keyOf(r, c)))
  if (algo === 'bfs') return runBfs(m, obs)
  if (algo === 'dfs') return runDfs(m, obs)
  if (algo === 'greedy') return runBestFirst('greedy', m, obs)
  return runBestFirst('astar', m, obs)
}

export function runLocalCompare(m: MapData): Record<Algo, Result> {
  return {
    bfs: runLocalAlgo('bfs', m),
    astar: runLocalAlgo('astar', m),
    dfs: runLocalAlgo('dfs', m),
    greedy: runLocalAlgo('greedy', m),
  }
}
