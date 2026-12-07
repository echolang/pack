import { lazy } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { Layout } from '@/components/Layout'
import { Home } from '@/pages/Home'
import { NotFound } from '@/pages/NotFound'
import { PackagePage } from '@/pages/Package'
import { Search } from '@/pages/Search'
import { VendorPage } from '@/pages/Vendor'

// pages few visits reach: loaded when first shown, under the Suspense in Layout
const Dashboard = lazy(() => import('@/pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const DocsPublishing = lazy(() => import('@/pages/Docs').then((m) => ({ default: m.DocsPublishing })))
const DocsRepositories = lazy(() => import('@/pages/Docs').then((m) => ({ default: m.DocsRepositories })))
const NewPackage = lazy(() => import('@/pages/NewPackage').then((m) => ({ default: m.NewPackage })))
const SignedIn = lazy(() => import('@/pages/SignedIn').then((m) => ({ default: m.SignedIn })))
const Tokens = lazy(() => import('@/pages/Tokens').then((m) => ({ default: m.Tokens })))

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
