import type { MouseEvent } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Makes a whole table row open its details page. Links and buttons inside the
 * row keep doing their own job, dragging to select text does not navigate, and
 * Ctrl/Cmd or middle click opens a new tab as it would on a link.
 *
 * Keep a real link in the row too: that is what keyboard users follow.
 *
 *   const rowLink = useRowLink();
 *   <tr {...rowLink(href)} className="cursor-pointer …">
 */
export function useRowLink() {
  const router = useRouter();

  return (href: string) => {
    const open = (event: MouseEvent<HTMLElement>) => {
      if ((event.target as HTMLElement).closest('a, button, input, label')) return;
      if (window.getSelection()?.toString()) return;

      if (event.ctrlKey || event.metaKey || event.button === 1) {
        window.open(href, '_blank', 'noopener');
      } else {
        router.push(href);
      }
    };

    return {
      onClick: open,
      onAuxClick: (event: MouseEvent<HTMLElement>) => {
        if (event.button === 1) open(event);
      },
    };
  };
}
