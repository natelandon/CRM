import { createFileRoute, Link } from '@tanstack/react-router'
import { buttonVariants } from '@/components/ui/button'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-semibold">SpeakerSite</h1>
      <Link to="/contact" className={buttonVariants()}>
        Book a talk
      </Link>
    </div>
  )
}
