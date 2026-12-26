import { http } from "./http";
import type {
  Balance,
  BestDates,
  Coverage,
  HistoryEntry,
  IsoDate,
  NotificationItem,
  Page,
  PlannedBalance,
  RequestStatus,
  TeamCalendar,
  User,
  VacationInput,
  VacationRequest,
} from "./types";

export const signIn = async (email: string, password: string) =>
  (await http.post<{ user: User }>("/auth/login", { email, password })).data.user;

export const signOut = () => http.post("/auth/logout");

export const getMe = async () => (await http.get<User>("/me")).data;

/** This year's balance, unless another year is given. */
export const getBalance = async (year?: number) => (await http.get<Balance>("/me/balance", { params: { year } })).data;

/** The balance, plus what requesting these dates would cost. */
export const getPlannedBalance = async (startDate: IsoDate, endDate: IsoDate, editedRequestId?: string) =>
  (await http.get<PlannedBalance>("/me/balance", { params: { startDate, endDate, editedRequestId } })).data;

export const getBestDates = async () => (await http.get<{ items: BestDates[] }>("/me/best-dates")).data.items;

export const getMyRequests = async () =>
  (await http.get<{ items: VacationRequest[] }>("/vacation-requests/mine")).data.items;

export const getRequest = async (id: string) =>
  (await http.get<VacationRequest>(`/vacation-requests/${id}`)).data;

export const createRequest = async (input: VacationInput) =>
  (await http.post<VacationRequest>("/vacation-requests", input)).data;

export const updateRequest = async (id: string, input: VacationInput) =>
  (await http.patch<VacationRequest>(`/vacation-requests/${id}`, input)).data;

export const cancelRequest = (id: string) => http.post(`/vacation-requests/${id}/cancel`);

// updatedAt tells which version was read: the API refuses to decide on a request edited since.
export const approveRequest = ({ id, updatedAt }: VacationRequest) =>
  http.post(`/vacation-requests/${id}/approve`, { updatedAt });

export const rejectRequest = ({ id, updatedAt }: VacationRequest, comment: string) =>
  http.post(`/vacation-requests/${id}/reject`, { updatedAt, comment });

export interface RequestFilters {
  status?: RequestStatus;
  userId?: string;
  page: number;
  pageSize: number;
}

export const getAllRequests = async (filters: RequestFilters) =>
  (await http.get<Page<VacationRequest>>("/vacation-requests", { params: filters })).data;

export const getUsers = async () => (await http.get<{ items: { id: string; name: string }[] }>("/users")).data.items;

export const getCalendar = async (from: IsoDate, to: IsoDate) =>
  (await http.get<TeamCalendar>("/calendar", { params: { from, to } })).data;

export const getCoverage = async (from: IsoDate, to: IsoDate, excludeUserId: string) =>
  (await http.get<Coverage>("/calendar/coverage", { params: { from, to, excludeUserId } })).data;

export const getHistory = async (requestId: string) =>
  (await http.get<{ items: HistoryEntry[] }>(`/vacation-requests/${requestId}/history`)).data.items;

export const getNotifications = async () =>
  (await http.get<{ unreadCount: number; items: NotificationItem[] }>("/notifications")).data;

export const markNotificationRead = (id: string) => http.post(`/notifications/${id}/read`);
