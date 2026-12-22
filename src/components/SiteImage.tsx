import Image, { type ImageProps } from 'next/image';
import { canOptimize } from '@/lib/images';

/**
 * Picture that may come from the admin panel: resized to the visitor's screen
 * when it is ours, shown as it is when it is a link to some other website.
 */
export default function SiteImage({ src, alt, ...rest }: Omit<ImageProps, 'src'> & { src: string }) {
  const url = /^(\/|https?:|data:|blob:)/.test(src) ? src : `/${src}`;
  return <Image src={url} alt={alt} unoptimized={!canOptimize(url)} {...rest} />;
}
