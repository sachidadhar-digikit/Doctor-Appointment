import type { DoctorCardDto, Paginated, SessionUser } from '@dbys/shared';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Seo } from '@/components/common';
import { EmailSignIn } from '@/components/email-sign-in';
import { SlotChip } from '@/components/doctor-card';
import { Photo } from '@/components/ui/display';
import { api } from '@/lib/api';
import { useConfig, useSetUser } from '@/lib/hooks';
import { useTheme } from '@/lib/theme';

function Showcase() {
  const doctors = useQuery({
    queryKey: ['public', 'doctors', 'featured'],
    queryFn: async () => (await api.get<Paginated<DoctorCardDto>>('/doctors?featured=true&limit=9')).items,
  });
  return (
    <div className="hidden flex-col justify-center gap-8 rounded-3xl bg-band p-10 text-white lg:flex">
      <p className="max-w-sm font-display text-3xl leading-tight font-extrabold">
        Your doctor, at an hour that suits you
      </p>
      <ul className="space-y-3">
        {doctors.data?.slice(0, 3).map((doctor, i) => (
          <li
            key={doctor.id}
            className="flex w-fit max-w-full items-center gap-3 rounded-2xl bg-surface p-3 pr-5 text-ink shadow-pop"
            style={{ marginLeft: `${i * 1.75}rem` }}
          >
            <Photo src={doctor.avatarUrl} name={doctor.name} className="size-14" />
            <div className="min-w-0">
              <p className="truncate font-bold">{doctor.name}</p>
              <p className="mb-1 truncate text-sm text-muted">{doctor.specialty.name}</p>
              <SlotChip start={doctor.nextSlot} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LoginPage() {
  const config = useConfig();
  const setUser = useSetUser();
  const { isDark } = useTheme();
  const [params] = useSearchParams();
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  // Needs a client id in the browser and on the server.
  const googleReady = Boolean(clientId && config.data?.googleEnabled);

  // Once the user is set, the guest-only route moves them on to where they were going.
  const google = useMutation({
    mutationFn: (credential: string) => api.post<{ user: SessionUser }>('/auth/google', { credential }),
    onSuccess: ({ user }) => setUser(user),
  });

  return (
    <div className="container-page grid grid-cols-1 gap-8 py-8 lg:min-h-[36rem] lg:grid-cols-2 lg:py-12">
      <Seo title="Log in" noindex description="Log in with email or Google." />
      <div className="mx-auto flex w-full max-w-md flex-col justify-center">
        <h1 className="text-3xl font-extrabold">Log in to dbys</h1>
        <p className="mt-2 text-muted">
          {params.get('next') ? 'Sign in to continue where you left off.' : 'Book and manage your visits.'}
        </p>

        {googleReady && (
          // Google's frame is light-only: on a dark page the browser paints it white unless this box is light too.
          // It also loads below Google's placeholder button, so lay it on top or two buttons flash.
          <div className="mt-6 min-h-11 scheme-light [&_iframe]:absolute!" data-testid="google-sign-in">
            <GoogleOAuthProvider clientId={clientId!}>
              <GoogleLogin
                text="continue_with"
                size="large"
                shape="pill"
                width="320"
                theme={isDark ? 'filled_black' : 'outline'}
                onSuccess={({ credential }) => credential && google.mutate(credential)}
                onError={() => toast.error('Google sign-in failed. Please try again.')}
              />
            </GoogleOAuthProvider>
          </div>
        )}
        <EmailSignIn />
      </div>
      <Showcase />
    </div>
  );
}
