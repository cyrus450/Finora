import { useEffect, useState } from 'react'
import { api } from './api'
export function useResource(url, version) {
  const [result, set] = useState({ data: null, error: '', url: null, version: null })
  useEffect(() => {
    let active = true
    api
      .get(url)
      .then((r) => {
        if (active) set({ data: r.data, error: '', url, version })
      })
      .catch((e) => {
        if (active) set({ data: null, error: e.message, url, version })
      })
    return () => {
      active = false
    }
  }, [url, version])
  return result.url === url && result.version === version ? result : { data: null, error: '' }
}
