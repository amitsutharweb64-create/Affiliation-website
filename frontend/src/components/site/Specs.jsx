import { ChevronDown, Cpu, HardDrive, MemoryStick, Palette, Signal } from 'lucide-react';

// The facts people look for first, in this order. They come from the product's filter values.
const KEY_FACTS = [['ram', 'RAM', MemoryStick], ['storage', 'Storage', HardDrive], ['processor', 'Processor', Cpu], ['network', 'Network', Signal], ['color', 'Colour', Palette]];

const Rows = ({ items }) => (
  <dl className="grid gap-x-10 px-4 py-1 sm:px-6 md:grid-cols-2 [&>div:first-child]:border-t-0 md:[&>div:nth-child(2)]:border-t-0">
    {items.map((s) => (
      <div key={s.label} className="grid grid-cols-[minmax(6.5rem,2fr)_3fr] gap-4 border-t border-line py-3">
        <dt className="text-muted">{s.label}</dt>
        <dd className="min-w-0 font-medium break-words">{s.value}</dd>
      </div>
    ))}
  </dl>
);

export function Specs({ groups, facets = {} }) {
  const facts = KEY_FACTS.filter(([key]) => facets[key]);
  return (
    <section className="mt-16" aria-labelledby="specifications">
      <h2 id="specifications" className="text-3xl">Specifications</h2>

      {facts.length > 1 && (
        <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 rounded-lg sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none bg-leaf-deep px-5 py-5 text-white sm:px-7">
          {facts.map(([key, label, Icon]) => (
            <li key={key} className="flex items-center gap-3">
              <Icon className="size-7 shrink-0 text-marigold" strokeWidth={1.75} aria-hidden />
              <span className="leading-tight">
                <span className="block text-sm text-white/80">{label}</span>
                <span className="block text-lg font-semibold">{facets[key]}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 overflow-hidden rounded-lg border border-line">
        {groups.length === 1 ? (
          // One group needs nothing to open or close
          <>
            <h3 className="bg-mist px-4 py-3.5 text-lg sm:px-6">{groups[0].group}</h3>
            <Rows items={groups[0].items} />
          </>
        ) : (
          groups.map((g, i) => (
            <details key={g.group} open={i < 3} className="group/spec border-b border-line last:border-b-0">
              <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-4 bg-mist px-4 text-lg font-semibold transition-colors hover:bg-leaf-soft focus-visible:-outline-offset-3 sm:px-6 [&::-webkit-details-marker]:hidden">
                {g.group}
                <ChevronDown className="size-5 shrink-0 text-leaf transition-transform group-open/spec:rotate-180" aria-hidden />
              </summary>
              <Rows items={g.items} />
            </details>
          ))
        )}
      </div>
    </section>
  );
}
