import { zodResolver } from '@hookform/resolvers/zod';
import {
  FAMILY_LABELS,
  FAMILY_RELATIONS,
  familyMemberSchema,
  MAX_FAMILY_MEMBERS,
  type FamilyMemberDto,
  type FamilyMemberInput,
} from '@dbys/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { api } from '@/lib/api';

type Family = { family: FamilyMemberDto[] };
const KEY = ['me', 'family'];

export function useFamily(enabled = true) {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => (await api.get<Family>('/me/family')).family,
    enabled,
  });
}

/** "Who is this visit for?" on the booking form. An empty value means the account holder. */
export function VisitForField({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const family = useFamily();
  // Small enough to share a line with the next heading, so the form stays on one screen.
  if (!family.data?.length) {
    return (
      <Link to="/app/settings" className="text-sm font-semibold text-brand hover:underline">
        Add family
      </Link>
    );
  }
  return (
    <select
      aria-label="Who is this visit for?"
      className="h-7 max-w-44 rounded-field border border-field bg-surface px-1.5 text-sm"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">For me</option>
      {family.data.map((m) => (
        <option key={m.id} value={m.id}>
          For {m.name} ({FAMILY_LABELS[m.relation].toLowerCase()})
        </option>
      ))}
    </select>
  );
}

/** The list of relatives on the settings page. */
export function FamilySection() {
  const client = useQueryClient();
  const family = useFamily();
  const [adding, setAdding] = useState(false);
  const save = (data: Family) => client.setQueryData(KEY, data.family);

  const form = useForm<FamilyMemberInput>({
    resolver: zodResolver(familyMemberSchema),
    defaultValues: { name: '', relation: 'child', dateOfBirth: '' },
  });
  const add = useMutation({
    mutationFn: (values: FamilyMemberInput) => api.post<Family>('/me/family', values),
    onSuccess: (data) => {
      save(data);
      form.reset();
      setAdding(false);
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete<Family>(`/me/family/${id}`),
    onSuccess: save,
  });
  const { errors } = form.formState;
  const members = family.data ?? [];
  const failure = add.error ?? remove.error ?? family.error;

  return (
    <div>
      <h2 className="text-lg font-bold">Family members</h2>
      <p className="mt-1 text-sm text-muted">Book visits for your children, parents or partner.</p>

      {members.length > 0 && (
        <ul className="mt-3 divide-y">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="block font-semibold wrap-break-word">{m.name}</span>
                <span className="block text-sm text-muted">{FAMILY_LABELS[m.relation]}</span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Remove ${m.name}`}
                loading={remove.isPending && remove.variables === m.id}
                onClick={() => remove.mutate(m.id)}
              >
                <Trash2 aria-hidden /> Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      {failure && (
        <p className="mt-2 text-sm font-medium text-bad" role="alert">
          {failure.message}
        </p>
      )}

      {adding ? (
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          noValidate
          onSubmit={form.handleSubmit((v) => add.mutate(v))}
        >
          <Field label="Their name" error={errors.name?.message} className="sm:col-span-2">
            <Input {...form.register('name')} />
          </Field>
          <Field label="Relation to you" error={errors.relation?.message}>
            <Select {...form.register('relation')}>
              {FAMILY_RELATIONS.map((r) => (
                <option key={r} value={r}>
                  {FAMILY_LABELS[r]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Date of birth (optional)" error={errors.dateOfBirth?.message}>
            <Input type="date" {...form.register('dateOfBirth')} />
          </Field>
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" loading={add.isPending}>
              Save
            </Button>
            <Button variant="outline" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        members.length < MAX_FAMILY_MEMBERS && (
          <Button variant="outline" size="sm" className="mt-3" onClick={() => setAdding(true)}>
            Add a family member
          </Button>
        )
      )}
    </div>
  );
}
