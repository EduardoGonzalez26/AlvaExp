type Props = {
  data: Record<string, unknown>;
};

/**
 * JSON-LD script. Serialized with `<` escaped so a content string can never
 * close the script tag early (the data is local, but this keeps it safe).
 */
export function JsonLd({data}: Props) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");

  return (
    <script
      dangerouslySetInnerHTML={{__html: json}}
      type="application/ld+json"
    />
  );
}
