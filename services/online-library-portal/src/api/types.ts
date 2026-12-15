export interface Member {
  id: string;
  name: string;
  memberId: string;
  activeLoans: number;
  loanLimit: number;
  role: 'member' | 'staff';
  avatarUrl: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  format: 'Print' | 'eBook' | 'Audiobook';
  availability: string;
  coverUrl: string;
}

export interface Copy {
  id: string;
  bookId: string;
  status: 'Available' | 'Checked out';
}

export interface Loan {
  id: string;
  copyId: string;
  title: string;
  author: string;
  dueDate: string;
  status: 'Due in 8 days' | 'Renewable' | 'Checked out';
}

export interface Hold {
  id: string;
  title: string;
  author: string;
  queuePosition: number;
  queueLength: number;
  pickupLocation: string;
  pickupLocationId: string;
  status: 'Awaiting copy' | 'Waiting' | 'Ready';
}

export interface LibraryLocation {
  id: string;
  name: string;
}

export interface HealthResponse {
  status: 'healthy' | 'degraded';
  services: Record<string, 'online' | 'degraded' | 'offline'>;
}

export interface SearchResponse {
  items: Book[];
  total: number;
}

export interface MemberOverview {
  member: Member;
  loans: Loan[];
  holds: Hold[];
  recommendations: Book[];
}

export interface BookResponse {
  book: Book;
  copies: Copy[];
}

export interface ReturnResponse {
  loan: Loan;
  copy: Copy;
}

export interface AssistantCitation {
  label: string;
  href: string;
}

export interface AssistantResponse {
  answer: string;
  citations: AssistantCitation[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreateAccountRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  member: Member;
  token: string;
}

export interface ApiClient {
  getHealth(): Promise<HealthResponse>;
  searchCatalogue(query: string): Promise<SearchResponse>;
  getBook(id: string): Promise<BookResponse>;
  issueLoan(copyId: string, memberId: string): Promise<{ loan: Loan }>;
  renewLoan(loanId: string): Promise<{ loan: Loan }>;
  returnLoan(loanId: string): Promise<ReturnResponse>;
  placeHold(memberId: string, bookId: string, pickupLocationId: string): Promise<{ hold: Hold }>;
  changeHold(holdId: string, pickupLocationId: string): Promise<{ hold: Hold }>;
  cancelHold(holdId: string): Promise<{ status: 'cancelled' }>;
  chat(message: string, conversationId: string, attachments?: File[]): Promise<AssistantResponse>;
  staffIssueLoan(memberId: string, copyId: string, staffId: string): Promise<{ loan: Loan }>;
  getStaffMember(memberId: string): Promise<{ member: Member; loans: Loan[]; holds: Hold[] }>;
  login(input: LoginRequest): Promise<AuthResponse>;
  logout(): Promise<{ status: 'logged_out' }>;
  createAccount(input: CreateAccountRequest): Promise<AuthResponse>;
  getCurrentUser(): Promise<Member>;
  listLocations(): Promise<LibraryLocation[]>;
  getMemberOverview(memberId: string): Promise<MemberOverview>;
}
