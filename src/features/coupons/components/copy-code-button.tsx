import { CopyButton } from '@/components/ui/copy-button';

/** Copies a coupon code to the clipboard. */
export function CopyCodeButton({ code }: { code: string }) {
  return <CopyButton value={code} what="code" />;
}
