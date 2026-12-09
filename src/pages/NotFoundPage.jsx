import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '@/components/ui/States'
import { usePageTitle } from '@/hooks'

export default function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-12 sm:px-6 lg:px-8">
      <EmptyState
        className="w-full"
        icon={Compass}
        title="404 — page not found"
        description="That link doesn't lead anywhere. Head back home to find your ride."
        action={
          <Link to="/" className="btn btn-primary">
            Back to home
          </Link>
        }
      />
    </div>
  )
}
