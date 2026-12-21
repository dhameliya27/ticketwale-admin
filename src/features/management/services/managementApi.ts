import { websiteApiPath } from "../../../config/api";
import { request } from "../../../services/apiClient";
import type {
  DirectoryPage,
  DirectoryQuery,
  OrganizerDeletePreview,
  OrganizerDirectory,
  OrganizerEdit,
  OrganizerInput,
  OrganizerQuery,
  OrganizerRow,
  OrganizerAccessStatus,
  UserInput,
  UserRow,
} from "../types";

function list<T>(path: string, query: OrganizerQuery, signal: AbortSignal) {
  const params = new URLSearchParams({
    q: query.q,
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  if (query.organizationId) params.set("organizationId", query.organizationId);
  if (query.status) params.set("status", query.status);
  return request<T>(websiteApiPath + path + "?" + params, { signal });
}

function mutate<T>(
  path: string,
  method: "POST" | "PATCH" | "DELETE",
  body: object,
) {
  return request<T>(websiteApiPath + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export const listOrganizers = (query: OrganizerQuery, signal: AbortSignal) =>
  list<OrganizerDirectory>("/organizers", query, signal);
export const listUsers = (query: DirectoryQuery, signal: AbortSignal) =>
  list<DirectoryPage<UserRow>>("/users", query, signal);
export const getOrganizer = (id: string, signal: AbortSignal) =>
  request<OrganizerRow>(
    websiteApiPath + "/organizers/" + encodeURIComponent(id),
    { signal },
  );
function saveOrganizer(
  path: string,
  method: "POST" | "PATCH",
  body: OrganizerEdit,
  logo?: File,
) {
  if (!logo) return mutate<OrganizerRow>(path, method, body);
  const form = new FormData();
  form.append("organizer", JSON.stringify(body));
  form.append("logo", logo);
  return request<OrganizerRow>(websiteApiPath + path, { method, body: form });
}

export const createOrganizer = (body: OrganizerInput, logo?: File) =>
  saveOrganizer("/organizers", "POST", body, logo);
export const createUser = (body: UserInput) =>
  mutate<UserRow>("/users", "POST", body);
export const updateOrganizer = (id: string, body: OrganizerEdit, logo?: File) =>
  saveOrganizer("/organizers/" + encodeURIComponent(id), "PATCH", body, logo);
export const getOrganizerDeletePreview = (id: string, signal: AbortSignal) =>
  request<OrganizerDeletePreview>(
    websiteApiPath +
      "/organizers/" +
      encodeURIComponent(id) +
      "/delete-preview",
    { signal },
  );
export const deleteOrganizer = (
  id: string,
  confirmation: string,
  previewRef: string,
) =>
  mutate<{ id: string }>("/organizers/" + encodeURIComponent(id), "DELETE", {
    confirmation,
    previewRef,
  });
export const updateOrganizerStatus = (
  id: string,
  status: OrganizerAccessStatus,
) =>
  mutate<OrganizerRow>(
    "/organizers/" + encodeURIComponent(id) + "/status",
    "PATCH",
    { status },
  );
