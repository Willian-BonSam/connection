import { createClient } from '@neon/neon-js/supabase';

// Cliente do Neon (login + banco). allowAnonymous deixa visitantes lerem a agenda e enviarem pedidos de oração.
export const supabase = createClient({
  auth: { url: import.meta.env.VITE_NEON_AUTH_URL, allowAnonymous: true },
  dataApi: { url: import.meta.env.VITE_NEON_DATA_API_URL },
});

const months = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const weekdays = ['DOMINGO', 'SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÁBADO'];

export function eventView(row) {
  const date = new Date(`${row.event_date}T12:00:00Z`);
  return { ...row, time: row.time_label, eventDate: row.event_date, day: String(date.getUTCDate()).padStart(2, '0'), month: months[date.getUTCMonth()], weekday: weekdays[date.getUTCDay()] };
}
