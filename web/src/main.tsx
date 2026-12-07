import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { onSessionEnd } from '@/lib/api'
import { applyTheme, watchSystemTheme } from '@/lib/theme'
import { App } from './App'
import './index.css'

applyTheme()
watchSystemTheme()

const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } },
})

// a session forgotten (sign-out, or the server ended it) leaves nobody signed in
onSessionEnd(() => client.setQueryData(['me'], null))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
