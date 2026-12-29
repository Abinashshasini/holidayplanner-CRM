type Item = readonly [label: string, value: React.ReactNode];

export function DetailList({ items }: { items: Item[] }) {
  return (
    <dl className="mb-8 grid gap-x-8 gap-y-4 rounded-lg border border-line bg-white p-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-muted">{label}</dt>
          <dd className="mt-0.5 font-medium break-words">{value ?? "Not set"}</dd>
        </div>
      ))}
    </dl>
  );
}
