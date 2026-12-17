import type { Trip } from '../../model/types';
import { taxiCard } from '../../nav/amap';
import { ms } from '../../i18n/ms';

export function TaxiCard({ trip, date, itemId }: { trip: Trip; date: string; itemId: string; path?: string }) {
  const item = trip.days.find((d) => d.date === date)?.items.find((i) => i.id === itemId);
  if (!item?.place) return <div class="view empty">{ms.day.notFound}</div>;
  const card = taxiCard(item.place);
  return (
    <div class="taxi">
      <div class="taxi-big" data-testid="taxi-big" style={{ fontSize: '3.5rem' }}>{card.big}</div>
      {card.small && <div class="taxi-small">{card.small}</div>}
      {card.warning && <div class="taxi-warning">{card.warning}</div>}
      <p><a class="btn" href={`/hari/${date}`}>{ms.taxi.back}</a></p>
    </div>
  );
}
