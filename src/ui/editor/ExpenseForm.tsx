import { useState } from 'preact/hooks';
import type { Expense, Traveller } from '../../model/types';
import { fenToText, parseCnyToFen } from '../../money/amount';
import { ms } from '../../i18n/ms';
import { Field, Form, Select } from './fields';

const f = ms.editor.f;

export function ExpenseForm({ value, travellers, onSave, onCancel }: { value: Expense; travellers: Traveller[]; onSave: (v: Expense) => void; onCancel: () => void }) {
  const [v, setV] = useState(value);
  const [amount, setAmount] = useState(value.amountFen > 0 ? fenToText(value.amountFen) : '');
  const [bad, setBad] = useState(false);
  const save = () => {
    const fen = parseCnyToFen(amount);
    if (fen === null) return setBad(true);
    onSave({ ...v, amountFen: fen });
  };
  return (
    <Form onSave={save} onCancel={onCancel} error={bad ? ms.editor.badAmount : undefined}>
      <Field label={f.date} type="date" value={v.date} onInput={(x) => setV({ ...v, date: x })} />
      <Field label={f.title} value={v.title} onInput={(x) => setV({ ...v, title: x })} />
      <Field label={f.amount} value={amount} onInput={(x) => { setAmount(x); setBad(false); }} />
      <Select label={f.paidBy} value={v.paidBy} options={travellers.map((t) => [t.id, t.name])} onChange={(x) => setV({ ...v, paidBy: x })} />
    </Form>
  );
}
