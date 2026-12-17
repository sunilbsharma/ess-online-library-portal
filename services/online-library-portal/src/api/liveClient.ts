import type { ApiClient } from './types';

const configuredBaseUrl = import.meta.env.VITE_API_URL?.trim();
const baseUrl = configuredBaseUrl ? configuredBaseUrl.replace(/\/$/, '') : '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = 'The library service is temporarily unavailable.';
    try {
      const body = await response.json();
      message = body.error?.message ?? body.message ?? message;
    } catch {
      // Keep the default error message for non-JSON responses.
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const liveClient: ApiClient = {
  getHealth: () => request('/health'),
  searchCatalogue: (query) => request(`/catalogue/search?q=${encodeURIComponent(query)}`),
  getBook: (id) => request(`/catalogue/books/${encodeURIComponent(id)}`),
  issueLoan: (copyId, memberId) => request(`/member/loans/${encodeURIComponent(copyId)}/issue`, {
    method: 'POST',
    body: JSON.stringify({ memberId }),
  }),
  renewLoan: (loanId) => request(`/member/loans/${encodeURIComponent(loanId)}/renew`, { method: 'POST' }),
  returnLoan: (loanId) => request(`/member/loans/${encodeURIComponent(loanId)}/return`, { method: 'POST' }),
  placeHold: (memberId, bookId, pickupLocationId) => request('/member/holds', {
    method: 'POST',
    body: JSON.stringify({ memberId, bookId, pickupLocationId }),
  }),
  changeHold: (holdId, pickupLocationId) => request(`/member/holds/${encodeURIComponent(holdId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ pickupLocationId }),
  }),
  cancelHold: (holdId) => request(`/member/holds/${encodeURIComponent(holdId)}`, { method: 'DELETE' }),
  chat: (message, conversationId, attachments) => request('/assistant/chat', {
    method: 'POST',
    body: JSON.stringify({ message, conversationId, attachments: attachments?.map((file) => file.name) ?? [] }),
  }),
  staffIssueLoan: (memberId, copyId, staffId) => request(`/staff/members/${encodeURIComponent(memberId)}/loans/${encodeURIComponent(copyId)}/issue`, {
    method: 'POST',
    body: JSON.stringify({ staffId }),
  }),
  getStaffMember: (memberId) => request(`/staff/members/${encodeURIComponent(memberId)}`),
  login: (input) => request('/auth/login', { method: 'POST', body: JSON.stringify(input) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  createAccount: (input) => request('/auth/register', { method: 'POST', body: JSON.stringify(input) }),
  getCurrentUser: () => request('/auth/me'),
  listLocations: () => request('/locations'),
  getMemberOverview: (memberId) => request(`/member/${encodeURIComponent(memberId)}/overview`),
};
