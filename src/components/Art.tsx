/** Inline SVG from the design. `markup` is a constant from src/art, never user input. */
export function Art({ markup, label, className }: { markup: string; label?: string; className?: string }) {
  const html = label ? markup.replace("__LABEL__", label.replaceAll('"', "&quot;")) : markup;
  return <div className={className ? `art ${className}` : "art"} dangerouslySetInnerHTML={{ __html: html }} />;
}
