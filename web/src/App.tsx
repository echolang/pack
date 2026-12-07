import { createBrowserRouter, RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { Layout } from '@/components/Layout'
import { Dashboard } from '@/pages/Dashboard'
import { DocsPublishing, DocsRepositories } from '@/pages/Docs'
import { Home } from '@/pages/Home'
import { NewPackage } from '@/pages/NewPackage'
import { NotFound } from '@/pages/NotFound'
import { PackagePage } from '@/pages/Package'
import { Search } from '@/pages/Search'
import { SignedIn } from '@/pages/SignedIn'
import { Tokens } from '@/pages/Tokens'
import { VendorPage } from '@/pages/Vendor'

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/search', element: <Search /> },
      { path: '/packages/*', element: <PackagePage /> },
      { path: '/vendors/:name', element: <VendorPage /> },
      { path: '/new', element: <NewPackage /> },
      { path: '/dashboard', element: <Dashboard /> },
      { path: '/tokens', element: <Tokens /> },
      { path: '/docs', element: <DocsPublishing /> },
      { path: '/docs/publishing', element: <DocsPublishing /> },
      { path: '/docs/repositories', element: <DocsRepositories /> },
      { path: '/signed-in', element: <SignedIn /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

export function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast: 'bg-popover! text-popover-foreground! border-input! rounded-md! shadow-float! font-sans! text-[13px]!',
            description: 'text-muted-foreground!',
          },
        }}
      />
    </>
  )
}
