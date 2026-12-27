import type { ImgHTMLAttributes } from 'react'
import { photoSizes } from '@/site/photo-sizes'

type PhotoProps = ImgHTMLAttributes<HTMLImageElement> & {
  src: string
  alt: string
  /**
   * How wide the photo is drawn, so the browser can pick the smallest copy that looks sharp.
   * For cropped photos (object-cover), use the width before cropping, not the visible width.
   */
  sizes: string
}

/**
 * A site photo: smaller WebP copies for the browser to choose from, with its dimensions set so the
 * page doesn't jump while it loads. After adding a photo, run `node scripts/make-images.mjs`.
 */
export function Photo({ src, alt, sizes, ...props }: PhotoProps) {
  const size = photoSizes[src]
  const name = src.replace('/images/', '').replace('.jpg', '')
  const srcSet = size?.widths.map((w) => `/images/webp/${name}-${w}.webp ${w}w`).join(', ')
  return <img sizes={sizes} srcSet={srcSet} src={src} alt={alt} width={size?.width} height={size?.height} {...props} />
}
