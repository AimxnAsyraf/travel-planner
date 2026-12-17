import type { Place } from '../../model/types';

/** Place name with its Chinese name, and the Chinese address beneath when known. */
export function PlaceLines({ place }: { place: Place }) {
  return (
    <>
      <div>{place.name}{place.nameZh && <> <span lang="zh">{place.nameZh}</span></>}</div>
      {place.addressZh && <div class="place-address" lang="zh">{place.addressZh}</div>}
    </>
  );
}
