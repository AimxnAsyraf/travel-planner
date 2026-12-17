import type { Place, Trip } from '../../model/types';
import { taxiCard } from '../../nav/amap';
import { ms } from '../../i18n/ms';

const enc = encodeURIComponent;

/** Big Chinese text to show a driver, for any place. */
function PlaceCard({ place, backHref, backLabel }: { place: Place; backHref: string; backLabel: string }) {
  const card = taxiCard(place);
  return (
    <div class="taxi">
      <div class="taxi-big" data-testid="taxi-big" style={{ fontSize: '3.5rem' }}>{card.big}</div>
      {card.small && <div class="taxi-small">{card.small}</div>}
      {card.warning && <div class="taxi-warning">{card.warning}</div>}
      <p><a class="btn" href={backHref}>{backLabel}</a></p>
    </div>
  );
}

const NotFound = () => <div class="view empty">{ms.day.notFound}</div>;

// Route params arrive already decoded by preact-router; do not decode again.
export function TaxiCard({ trip, date, itemId }: { trip: Trip; date: string; itemId: string; path?: string }) {
  const item = trip.days.find((d) => d.date === date)?.items.find((i) => i.id === itemId);
  if (!item?.place) return <NotFound />;
  return <PlaceCard place={item.place} backHref={`/hari/${enc(date)}`} backLabel={ms.taxi.back} />;
}

export function BookingTaxiCard({ trip, bookingId }: { trip: Trip; bookingId: string; path?: string }) {
  const booking = trip.bookings.find((b) => b.id === bookingId);
  if (!booking?.place) return <NotFound />;
  return <PlaceCard place={booking.place} backHref={`/tempahan#booking-${enc(bookingId)}`} backLabel={ms.taxi.backBookings} />;
}
