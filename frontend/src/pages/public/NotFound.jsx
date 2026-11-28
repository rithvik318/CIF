import { Link } from 'react-router-dom'
import { Home, Search } from 'lucide-react'
import Button from '@/components/ui/Button'

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-6 py-20">
      <div className="text-center">
        <p className="font-display text-7xl font-extrabold text-iitblue">404</p>
        <span className="mx-auto mt-4 block h-1 w-12 rounded-full bg-gold" />
        <h1 className="mt-6 text-2xl font-bold text-navy">Page not found</h1>
        <p className="mx-auto mt-2 max-w-sm text-slate-500">
          The page you're looking for doesn't exist or may have been moved.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button to="/" size="lg">
            <Home className="h-5 w-5" /> Back to Home
          </Button>
          <Button to="/instruments" variant="secondary" size="lg">
            <Search className="h-5 w-5" /> Browse Instruments
          </Button>
        </div>
      </div>
    </div>
  )
}
