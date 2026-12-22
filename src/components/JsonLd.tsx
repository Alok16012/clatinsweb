/** Structured data for search engines and AI assistants. `<` is escaped so content can't close the tag. */
export default function JsonLd({ graph }: { graph: (object | null)[] }) {
  const data = { '@context': 'https://schema.org', '@graph': graph.filter(Boolean) };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
