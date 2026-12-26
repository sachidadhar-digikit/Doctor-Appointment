import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginPage } from '@/pages/public/login';
import { SymptomsPage } from '@/pages/public/symptoms';
import { mockApi, renderApp } from './utils';

const specialties = {
  items: [
    {
      id: '1',
      name: 'General Physician',
      slug: 'general-physician',
      icon: 'stethoscope',
      description: 'x',
      doctorCount: 3,
    },
    { id: '2', name: 'Cardiology', slug: 'cardiology', icon: 'heart', description: 'x', doctorCount: 2 },
    { id: '3', name: 'Pediatrics', slug: 'pediatrics', icon: 'baby', description: 'x', doctorCount: 2 },
  ],
};

describe('LoginPage', () => {
  it('asks for email and password, with no one-click accounts', async () => {
    mockApi({ '/config': { googleEnabled: false, uploadsEnabled: false }, '/doctors': { items: [] } });
    renderApp(<LoginPage />, '/login');
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Continue as/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId('google-sign-in')).not.toBeInTheDocument();
  });

  it('signs in with email and password', async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({
      '/config': { googleEnabled: false, uploadsEnabled: false },
      '/doctors': { items: [] },
      '/auth/login': {
        user: { id: '1', role: 'patient', name: 'Priya Sharma', favorites: [], onboarded: true },
      },
    });
    renderApp(<LoginPage />, '/login');
    await user.type(screen.getByLabelText('Email'), 'priya@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-long-password');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/auth/login'));
      expect(call).toBeDefined();
      expect(JSON.parse((call![1] as RequestInit).body as string)).toEqual({
        email: 'priya@example.com',
        password: 'a-long-password',
      });
    });
  });
});

describe('SymptomsPage', () => {
  it('suggests a specialty from the chosen symptoms and warns about emergencies', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('scrollTo', () => undefined);
    mockApi({ '/specialties': specialties });
    renderApp(<SymptomsPage />, '/symptoms');
    expect(screen.getByText(/Choose at least one symptom/)).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Chest and heart' }));
    await user.click(screen.getByRole('checkbox', { name: /Chest pain/i }));
    expect(await screen.findByText('Cardiology')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Call 112');
    expect(screen.getByText('For chest pain or pressure')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByText(/Choose at least one symptom/)).toBeInTheDocument();
  });
});
