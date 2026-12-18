import { useTranslations } from 'use-intl';
import type { PartCount } from './final-part-counts.js';

/** Lists the parts each element holds at the end of the first replication. */
export function FinalPartCountList({
  counts,
}: {
  counts: readonly PartCount[];
}) {
  const t = useTranslations('partCounts');

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">{t('title')}</h2>
      <ul>
        {counts.map(({ elementId, partCount }) => (
          <li key={elementId}>{t('item', { elementId, count: partCount })}</li>
        ))}
      </ul>
    </section>
  );
}
