import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

const lastQuery = new Map() // search, filters and page survive leaving a list and coming back

export function useList(path, defaults) {
  const [query, setQuery] = useState(() => lastQuery.get(path) ?? { pageNumber: 1, pageSize: 10, search: '', includeInactive: false, ...defaults })
  const [search, setSearch] = useState(query.search) // debounced copy of query.search
  useEffect(() => {
    lastQuery.set(path, query)
  }, [path, query])
  const client = useQueryClient()

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.search), 300)
    return () => clearTimeout(timer)
  }, [query.search])

  const params = { ...query, search }
  const { data, error, isFetching } = useQuery({
    queryKey: [path, params],
    queryFn: ({ signal }) => api.get(path, params, signal),
    placeholderData: keepPreviousData,
  })

  // the last row of a page was deleted
  useEffect(() => {
    if (data && !data.items.length && query.pageNumber > 1)
      setQuery((q) => ({ ...q, pageNumber: q.pageNumber - 1 }))
  }, [data, query.pageNumber])

  const update = (patch) => setQuery((q) => ({ ...q, pageNumber: 1, ...patch }))
  // a change in one section affects counts and names in the others
  const reload = () => client.invalidateQueries()
  return { data, error: error?.message ?? '', loading: isFetching, query, update, reload }
}
