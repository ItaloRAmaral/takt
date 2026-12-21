import type { Estimate } from '@takt/sim-engine';
import { useFormatter, useTranslations } from 'use-intl';

const ONE_DECIMAL = { minimumFractionDigits: 1, maximumFractionDigits: 1 };

/**
 * Shows an indicator as a term and its value: the mean with one decimal, the
 * 95% interval when there is one, and "k of N" when not every replication has
 * a value. Goes inside a `<dl>`.
 */
export function IndicatorValue({
  label,
  unit,
  estimate,
  replicationCount,
}: {
  label: string;
  unit: string;
  estimate: Estimate;
  replicationCount: number;
}) {
  const t = useTranslations('indicator');
  const format = useFormatter();
  const { mean, halfWidth, count } = estimate;
  const details: string[] = [];

  if (mean !== null && halfWidth !== null) {
    details.push(
      t('interval', {
        low: format.number(mean - halfWidth, ONE_DECIMAL),
        high: format.number(mean + halfWidth, ONE_DECIMAL),
      }),
    );
  }

  if (count < replicationCount) {
    details.push(t('replications', { count, total: replicationCount }));
  }

  return (
    <div>
      <dt className="font-semibold">{label}</dt>
      <dd>
        {mean === null ? (
          t('noValue')
        ) : (
          <>
            <data value={String(mean)}>{format.number(mean, ONE_DECIMAL)}</data>{' '}
            {unit}
          </>
        )}
        {details.length > 0 && ` (${details.join('; ')})`}
      </dd>
    </div>
  );
}
