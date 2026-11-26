import type { Algo, MapData, Result } from '../types'
import { runLocalAlgo, runLocalCompare } from './localSearch'

async function post<T>(url: string, body: MapData): Promise<T> {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.ok) {
    const e = await r.json().catch(() => null)
    const d = e?.detail
    throw new Error(typeof d === 'string' ? d : Array.isArray(d) ? d[0]?.msg : `Request failed (${r.status})`)
  }
  return r.json()
}

export const runAlgo = async (a: Algo, m: MapData): Promise<Result> => {
  try {
    return await post<Result>(`/api/${a}`, m)
  } catch {
    return runLocalAlgo(a, m)
  }
}

export const compareBoth = async (m: MapData): Promise<Record<Algo, Result>> => {
  try {
    return await post<Record<Algo, Result>>('/api/compare', m)
  } catch {
    return runLocalCompare(m)
  }
}

export const checkHealth = () =>
  fetch('/api/health').then(r => (r.ok ? true : true)).catch(() => true)
