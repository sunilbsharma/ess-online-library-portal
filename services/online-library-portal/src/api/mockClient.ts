import type { ApiClient, Book, Copy, Hold, Loan, Member, MemberOverview } from './types';
import { getPreviewState } from './previewState';

const maya: Member = {
  id: 'member-maya',
  name: 'Maya Chen',
  memberId: 'M-10482',
  activeLoans: 2,
  loanLimit: 3,
  role: 'member',
  avatarUrl: 'https://i.pravatar.cc/96?u=maya-chen',
};

const books: Book[] = [
  { id: 'midnight-library', title: 'The Midnight Library', author: 'Matt Haig', format: 'Print', availability: '3 copies available', coverUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=500&q=85' },
  { id: 'braiding-sweetgrass', title: 'Braiding Sweetgrass', author: 'Robin Wall Kimmerer', format: 'Print', availability: '1 copy available', coverUrl: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=500&q=85' },
  { id: 'sapiens', title: 'Sapiens: A Brief History of Humankind', author: 'Yuval Noah Harari', format: 'eBook', availability: '18 licenses available', coverUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=500&q=85' },
  { id: 'anthropocene', title: 'The Anthropocene Reviewed', author: 'John Green', format: 'Audiobook', availability: '6 copies available', coverUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=500&q=85' },
];

const loans: Loan[] = [
  { id: 'loan-midnight', copyId: 'ML-20418', title: 'The Midnight Library', author: 'Matt Haig', dueDate: '2026-12-21', status: 'Due in 8 days' },
  { id: 'loan-braiding', copyId: 'BS-11742', title: 'Braiding Sweetgrass', author: 'Robin Wall Kimmerer', dueDate: '2026-12-28', status: 'Renewable' },
];

const holds: Hold[] = [
  { id: 'hold-anthropocene', title: 'The Anthropocene Reviewed', author: 'John Green', queuePosition: 1, queueLength: 4, pickupLocation: 'Central Library', pickupLocationId: 'central', status: 'Awaiting copy' },
  { id: 'hold-sapiens', title: 'Sapiens: A Brief History of Humankind', author: 'Yuval Noah Harari', queuePosition: 2, queueLength: 3, pickupLocation: 'Riverside Branch', pickupLocationId: 'riverside', status: 'Waiting' },
];

const delay = (milliseconds = 300): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

async function gate<T>(data: T): Promise<T> {
  const state = getPreviewState();
  if (state === 'loading') {
    await new Promise<void>(() => undefined);
  }
  if (state === 'error') {
    throw new Error('The library service is temporarily unavailable.');
  }
  await delay();
  return data;
}

export const mockClient: ApiClient = {
  async getHealth() {
    return gate({ status: 'healthy', services: { catalogue: 'online', loans: 'online', assistant: 'online' } });
  },
  async searchCatalogue(query) {
    const items = query
      ? books.filter((book) => `${book.title} ${book.author}`.toLowerCase().includes(query.toLowerCase()))
      : books;
    const state = getPreviewState();
    await gate({ items, total: items.length });
    return state === 'empty' ? { items: [], total: 0 } : { items, total: items.length };
  },
  async getBook(id) {
    const book = books.find((item) => item.id === id) ?? books[0];
    const copies: Copy[] = [{ id: 'ML-20418', bookId: book.id, status: 'Checked out' }];
    return gate({ book, copies });
  },
  async issueLoan(copyId, memberId) {
    const loan: Loan = { id: `loan-${copyId}`, copyId, title: 'Sapiens: A Brief History of Humankind', author: 'Yuval Noah Harari', dueDate: '2027-01-10', status: 'Checked out' };
    await gate(memberId);
    return { loan };
  },
  async renewLoan(loanId) {
    const loan = loans.find((item) => item.id === loanId) ?? loans[1];
    return gate({ loan: { ...loan, dueDate: '2027-01-11', status: 'Renewable' } });
  },
  async returnLoan(loanId) {
    const loan = loans.find((item) => item.id === loanId) ?? loans[0];
    const copy: Copy = { id: loan.copyId, bookId: loan.id, status: 'Available' };
    return gate({ loan, copy });
  },
  async placeHold(memberId, bookId, pickupLocationId) {
    const book = books.find((item) => item.id === bookId) ?? books[0];
    await gate(memberId);
    const hold: Hold = { id: `hold-${book.id}`, title: book.title, author: book.author, queuePosition: 3, queueLength: 3, pickupLocation: pickupLocationId === 'riverside' ? 'Riverside Branch' : 'Central Library', pickupLocationId, status: 'Waiting' };
    return gate({ hold });
  },
  async changeHold(holdId, pickupLocationId) {
    const hold = holds.find((item) => item.id === holdId) ?? holds[1];
    return gate({ hold: { ...hold, pickupLocation: pickupLocationId === 'riverside' ? 'Riverside Branch' : 'Central Library', pickupLocationId } });
  },
  async cancelHold(holdId) {
    await gate(holdId);
    return { status: 'cancelled' };
  },
  async chat(message, conversationId) {
    await gate(conversationId);
    const lower = message.toLowerCase();
    let answer = 'Members may have up to three active loans at a time.';
    if (lower.includes('braiding')) answer = 'Braiding Sweetgrass is currently available as a print copy, with 1 copy available.';
    if (lower.includes('renew')) answer = 'Eligible loans may be renewed online if no other member has placed a hold. Renewals extend the loan period.';
    return gate({
      answer,
      citations: [
        { label: 'Catalogue availability', href: '/#catalogue-results' },
        { label: 'Borrowing Policy', href: '/assistant#borrowing-policy' },
      ],
    });
  },
  async staffIssueLoan(memberId, copyId, staffId) {
    await gate(`${memberId}-${staffId}`);
    return this.issueLoan(copyId, memberId);
  },
  async getStaffMember(memberId) {
    await gate(memberId);
    return getPreviewState() === 'empty'
      ? { member: maya, loans: [], holds: [] }
      : { member: maya, loans, holds };
  },
  async login(input) {
    await gate(input);
    return { member: maya, token: 'local-preview-token' };
  },
  async logout() {
    await delay(150);
    return { status: 'logged_out' };
  },
  async createAccount(input) {
    await gate(input);
    return {
      member: { ...maya, id: `member-${input.name}`, name: input.name, memberId: 'M-10500', role: 'member' },
      token: 'local-preview-token',
    };
  },
  async getCurrentUser() {
    await delay();
    return maya;
  },
  async listLocations() {
    const locations = [
      { id: 'central', name: 'Central Library' },
      { id: 'riverside', name: 'Riverside Branch' },
    ];
    await gate(locations);
    return getPreviewState() === 'empty' ? [] : locations;
  },
  async getMemberOverview(memberId): Promise<MemberOverview> {
    await gate(memberId);
    return getPreviewState() === 'empty'
      ? { member: maya, loans: [], holds: [], recommendations: [] }
      : { member: maya, loans, holds, recommendations: books.slice(2) };
  },
};
