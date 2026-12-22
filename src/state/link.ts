/** Uygulamanın adresi, `#` öncesi */
export const baseUrl = () => location.href.split('#')[0];

export type LinkResult = 'paylasildi' | 'kopyalandi' | 'vazgecti' | 'olmadi';

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Telefonda paylaşım menüsü, bilgisayarda panoya kopyalama. */
export async function shareLink(hash: string, text: string): Promise<LinkResult> {
  const url = baseUrl() + hash;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ text, url });
      return 'paylasildi';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'vazgecti';
    }
  }
  return (await copyText(`${text}\n${url}`)) ? 'kopyalandi' : 'olmadi';
}
