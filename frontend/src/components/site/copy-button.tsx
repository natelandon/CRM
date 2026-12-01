import { useState } from 'react'

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
      className="rounded-md border border-ink/20 px-3 py-1.5 text-[0.9rem] font-semibold text-ink transition-colors hover:bg-lichen"
    >
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </button>
  )
}
