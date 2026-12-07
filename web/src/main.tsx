import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { getToken, onTokenChange } from '@/lib/api'
import { applyTheme, watchSystemTheme } from '@/lib/theme'
import { App } from './App'
import './index.css'

applyTheme()
watchSystemTheme()

const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } },
})

// a token set or dropped (sign-in, sign-out, a 401) changes who the user is
onTokenChange(() => {
  if (getToken()) void client.invalidateQueries({ queryKey: ['me'] })
  else client.setQueryData(['me'], null)
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
