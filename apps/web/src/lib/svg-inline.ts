/**
 * Defensive client-side sanitization. The backend already sanitizes uploaded
 * SVGs (strip <script>, on* handlers, javascript: URIs), but we apply a final
 * pass before injecting raw markup via dangerouslySetInnerHTML so a leaky
 * upstream cannot silently introduce executable content.
 */
export function sanitizeSvgMarkup(input: string): string {
  return input
    .replace(/<\s*script[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*script[^>]*\/>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*"[^"]*"/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*'[^']*'/gi, '')
    .replace(/\s+href\s*=\s*"\s*javascript:[^"]*"/gi, '')
    .replace(/\s+xlink:href\s*=\s*"\s*javascript:[^"]*"/gi, '');
}
