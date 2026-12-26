import { TIMEZONE, type AppointmentDto } from '@dbys/shared';
import { CalendarPlus } from 'lucide-react';
import { Link } from 'react-router';
import { AppointmentCard } from '@/components/appointment-card';
import { Button } from '@/components/ui/button';

const FINISHED = ['completed', 'cancelled', 'declined', 'no_show', 'expired'];

/** A patient can go back to the same doctor once a visit is over. */
export const canBookAgain = (a: AppointmentDto) =>
  a.viewer === 'patient' &&
  Boolean(a.doctor.slug) &&
  (FINISHED.includes(a.status) || new Date(a.end) < new Date());

export function BookAgainButton({ appointment }: { appointment: AppointmentDto }) {
  if (!canBookAgain(appointment)) return null;
  return (
    <Button asChild size="sm" variant="outline">
      <Link to={`/doctors/${appointment.doctor.slug}?mode=${appointment.mode}`}>
        <CalendarPlus aria-hidden /> Book again
      </Link>
    </Button>
  );
}

const monthOf = (value: string) =>
  new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: TIMEZONE }).format(
    new Date(value),
  );

/** Past visits, newest first, under the month each one happened in. */
export function VisitHistory({ visits }: { visits: AppointmentDto[] }) {
  const months = new Map<string, AppointmentDto[]>();
  for (const visit of visits) {
    const month = monthOf(visit.start);
    months.set(month, [...(months.get(month) ?? []), visit]);
  }

  return (
    <div className="space-y-6">
      {[...months].map(([month, list]) => (
        <section key={month} aria-label={month}>
          <h3 className="mb-3 font-bold">{month}</h3>
          <ol className="ml-1.5 space-y-3 border-l-2 pl-5">
            {list.map((visit) => (
              <li key={visit.id} className="relative grid grid-cols-1">
                <span
                  className="absolute top-6 -left-[1.69rem] size-3 rounded-full border-2 border-brand bg-surface"
                  aria-hidden
                />
                <AppointmentCard appointment={visit} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
