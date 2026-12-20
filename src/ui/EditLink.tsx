import { ms } from '../i18n/ms';
import { editHref, type EditScope } from './editScope';
import { Pencil } from './icons';

/** The Sunting button: opens the editor for this page's part of the trip only. */
export function EditLink({ scope }: { scope: EditScope }) {
  return <a class="edit-link" href={editHref(scope)}><Pencil />{ms.overview.edit}</a>;
}
