/** Browser helpers for the referral pages. Kept out of the component file so
 * fast refresh still works there. */

/** Copy to clipboard, with the fallback older browsers need. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.parentNode?.removeChild(el);
    return ok;
  }
}

/** Downloads a string as a file, for the QR assets. */
export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
