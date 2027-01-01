/** 全角・半角や大文字・小文字の違いを無視して比べるための正規化 */
export const normalize = (text: string) => text.normalize("NFKC").toLowerCase().trim();
