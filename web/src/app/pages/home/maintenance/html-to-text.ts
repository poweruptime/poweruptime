/** The text of an HTML description in one line. Scripts do not run and images are not loaded. */
export function htmlToText(html: string | undefined) {
  if (!html) return '';
  // Marks where lines end, because the text of `<p>a</p><p>b</p>` would be `ab`
  const lines = html
    .replace(/\s+/g, ' ')
    .replace(/<(br|\/(p|div|li|h\d|tr|blockquote|pre))\b/gi, '\n$&')
    .replace(/<\/t[dh]\b/gi, ' $&');
  const text = new DOMParser().parseFromString(lines, 'text/html').body.textContent ?? '';
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line)
    .join(' · ');
}
