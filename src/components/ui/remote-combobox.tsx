import { useEffect, useMemo, useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { SearchableCombobox, MultiSelect } from './combobox'
import type { SelectOption } from './select-field'

export interface RemoteComboboxOption extends SelectOption {
  data?: unknown
}

export interface RemoteOptionPage {
  items: RemoteComboboxOption[]
  page: number
  totalPages: number
}

interface RemoteBaseProps {
  remoteKey: string
  fetchPage: (search: string, page: number) => Promise<RemoteOptionPage>
  selectedOptions?: RemoteComboboxOption[]
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  disabled?: boolean
  className?: string
  enabled?: boolean
  debounceMs?: number
}

function useRemoteOptions({
  remoteKey,
  fetchPage,
  selectedOptions = [],
  enabled = true,
  debounceMs = 350,
}: RemoteBaseProps) {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    setSearch('')
    setDebouncedSearch('')
  }, [remoteKey])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), debounceMs)
    return () => window.clearTimeout(timer)
  }, [search, debounceMs])

  const query = useInfiniteQuery({
    queryKey: ['remote-combobox', remoteKey, debouncedSearch],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchPage(debouncedSearch, pageParam),
    getNextPageParam: (lastPage) => (lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined),
    enabled,
    retry: false,
  })

  const options = useMemo(() => {
    const map = new Map<string, RemoteComboboxOption>()
    for (const page of query.data?.pages ?? []) {
      for (const option of page.items) map.set(option.value, option)
    }
    for (const option of selectedOptions) {
      if (!map.has(option.value)) map.set(option.value, option)
    }
    return Array.from(map.values())
  }, [query.data, selectedOptions])

  return {
    options,
    search,
    setSearch,
    query,
  }
}

interface RemoteComboboxProps extends RemoteBaseProps {
  value: string
  onValueChange: (value: string) => void
  selectedOption?: RemoteComboboxOption | null
  onSelectOption?: (option: RemoteComboboxOption | undefined) => void
}

export function RemoteCombobox({
  value,
  onValueChange,
  remoteKey,
  fetchPage,
  selectedOption,
  selectedOptions,
  onSelectOption,
  placeholder = 'Seleccionar...',
  searchPlaceholder = 'Buscar...',
  emptyText = 'No se encontraron resultados',
  disabled,
  className,
  enabled,
  debounceMs,
}: RemoteComboboxProps) {
  const [cachedSelected, setCachedSelected] = useState<RemoteComboboxOption | null>(null)
  const allSelected = useMemo(() => {
    const selected = selectedOption ?? (cachedSelected?.value === value ? cachedSelected : null)
    return selected ? [selected, ...(selectedOptions ?? [])] : selectedOptions
  }, [selectedOption, selectedOptions, cachedSelected, value])
  const remote = useRemoteOptions({ remoteKey, fetchPage, selectedOptions: allSelected, enabled, debounceMs })

  function handleValueChange(nextValue: string) {
    const option = remote.options.find((item) => item.value === nextValue)
    setCachedSelected(option ?? null)
    onValueChange(nextValue)
    onSelectOption?.(option)
  }

  return (
    <SearchableCombobox
      value={value}
      onValueChange={handleValueChange}
      options={remote.options}
      placeholder={placeholder}
      searchPlaceholder={searchPlaceholder}
      emptyText={remote.query.isError ? 'No se pudieron cargar las opciones.' : emptyText}
      loading={remote.query.isLoading}
      disabled={disabled || enabled === false}
      className={className}
      onSearchChange={remote.setSearch}
      onLoadMore={() => void remote.query.fetchNextPage()}
      hasMore={remote.query.hasNextPage}
      loadingMore={remote.query.isFetchingNextPage}
    />
  )
}

interface RemoteMultiComboboxProps extends RemoteBaseProps {
  values: string[]
  onValuesChange: (values: string[]) => void
}

export function RemoteMultiCombobox({
  values,
  onValuesChange,
  remoteKey,
  fetchPage,
  selectedOptions,
  placeholder = 'Seleccionar...',
  searchPlaceholder = 'Buscar...',
  emptyText = 'No se encontraron resultados',
  disabled,
  className,
  enabled,
  debounceMs,
}: RemoteMultiComboboxProps) {
  const [cachedSelected, setCachedSelected] = useState<RemoteComboboxOption[]>([])
  const allSelected = useMemo(() => {
    const map = new Map<string, RemoteComboboxOption>()
    for (const option of selectedOptions ?? []) map.set(option.value, option)
    for (const option of cachedSelected) map.set(option.value, option)
    return Array.from(map.values())
  }, [selectedOptions, cachedSelected])
  const remote = useRemoteOptions({ remoteKey, fetchPage, selectedOptions: allSelected, enabled, debounceMs })

  function handleValuesChange(nextValues: string[]) {
    const added = nextValues.filter((item) => !values.includes(item))
    if (added.length > 0) {
      const options = remote.options.filter((option) => added.includes(option.value))
      setCachedSelected((current) => {
        const map = new Map(current.map((option) => [option.value, option]))
        for (const option of options) map.set(option.value, option)
        return Array.from(map.values())
      })
    }
    onValuesChange(nextValues)
  }

  return (
    <MultiSelect
      values={values}
      onValuesChange={handleValuesChange}
      options={remote.options}
      placeholder={placeholder}
      searchPlaceholder={searchPlaceholder}
      emptyText={remote.query.isError ? 'No se pudieron cargar las opciones.' : emptyText}
      loading={remote.query.isLoading}
      disabled={disabled || enabled === false}
      className={className}
      onSearchChange={remote.setSearch}
      onLoadMore={() => void remote.query.fetchNextPage()}
      hasMore={remote.query.hasNextPage}
      loadingMore={remote.query.isFetchingNextPage}
      // Mientras queden páginas sin cargar no se puede seleccionar "todos".
      showSelectAll={!remote.query.hasNextPage}
    />
  )
}
