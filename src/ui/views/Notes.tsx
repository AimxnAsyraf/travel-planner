import { Fragment } from 'preact';

/** Notes text with its line breaks kept (one <br> per newline). */
export function Notes({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <p class="item-notes">
      {lines.map((l, i) => <Fragment key={i}>{i > 0 && <br />}{l}</Fragment>)}
    </p>
  );
}
