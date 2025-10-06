import "server-only";

import { apiRequest, ApiError, isApiConfigured } from "@/lib/api";

const DEFAULT_CLASS_YEAR = (() => {
  const raw = process.env.CLASS_DEFAULT_YEAR;
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) ? parsed : 2023;
})();

export type Member = {
  id: string;
  name: string;
  year?: number;
  program?: string;
  email?: string;
  studentId?: string;
};

export type Author = {
  id: string;
  name: string;
  avatarUrl?: string | null;
  program?: string;
  year?: number;
};

export type Comment = {
  id: string;
  content: string;
  author: Author;
  createdAt: string;
};

export type Post = {
  id: string;
  content: string;
  author: Author;
  createdAt: string;
  likeCount: number;
  liked: boolean;
  commentsCount: number;
  comments?: Comment[];
};

export async function fetchMembers(year?: number) {
  if (!isApiConfigured()) return [];

  const targetYear = year ?? DEFAULT_CLASS_YEAR;
  try {
    const response = await apiRequest<{ data?: unknown }>({
      path: `/class/${targetYear}`,
    });

    const payload = (response as { data?: unknown }).data ?? response;
    const membersRaw = Array.isArray(payload) ? payload : [];
    return membersRaw.map(member => normalizeMember(member, targetYear));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return [];
    }
    throw error;
  }
}

export async function fetchPosts(options: { includeComments?: boolean; viewerId?: string } = {}) {
  if (!isApiConfigured()) return [];

  try {
    const response = await apiRequest<{ data?: unknown }>({
      path: "/status",
    });

    const payload = (response as { data?: unknown }).data ?? response;
    const postsRaw = Array.isArray(payload) ? payload : [];
    const posts = postsRaw
      .map(post => normalizePost(post, options.viewerId))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    if (!options.includeComments) {
      return posts.map(post => ({ ...post, comments: undefined }));
    }

    return posts;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403 || error.status === 404)) {
      return [];
    }
    throw error;
  }
}

export async function fetchComments(postId: string) {
  if (!isApiConfigured()) return [];
  if (!postId) return [];

  // Comments are included in the status payload; fallback to empty array.
  return [];
}

export async function fetchSession() {
  return null;
}

function normalizeMember(member: unknown, fallbackYear?: number): Member {
  const source = member as Record<string, unknown>;
  const id =
    String(source.id ?? source._id ?? source.memberId ?? source.studentId ?? source.email ?? crypto.randomUUID());
  const fullName =
    String(
      source.name ?? source.fullName ?? source.displayName ?? `${source.firstname ?? ""} ${source.lastname ?? ""}`,
    )
      .trim()
      .replace(/\s+/g, " ");
  const name = fullName || "ไม่ระบุชื่อ";

  const education = (source.education ?? {}) as Record<string, unknown>;

  const normalized: Member = { id, name };
  if (typeof source.year === "number") normalized.year = source.year;
  if (typeof education.enrollmentYear === "string" && education.enrollmentYear) {
    const parsed = Number(education.enrollmentYear);
    if (!Number.isNaN(parsed)) normalized.year = parsed;
  }
  if (!normalized.year && typeof education.year === "number") normalized.year = education.year;
  if (!normalized.year && typeof fallbackYear === "number") normalized.year = fallbackYear;
  if (typeof education.major === "string") normalized.program = education.major;
  if (typeof education.program === "string" && !normalized.program) normalized.program = education.program;
  if (typeof source.email === "string") normalized.email = source.email;
  if (typeof education.studentId === "string") normalized.studentId = education.studentId;
  if (typeof source.studentId === "string" && !normalized.studentId) normalized.studentId = source.studentId;

  return normalized;
}

function normalizePost(post: unknown, viewerId?: string): Post {
  const source = post as Record<string, unknown>;
  const id = String(source.id ?? source._id ?? source.postId ?? source.uuid ?? crypto.randomUUID());
  const content = String(source.content ?? source.text ?? source.status ?? "").trim();
  const createdAt = formatDate(source.createdAt ?? source.created_at ?? source.timestamp ?? Date.now());
  const authorRaw = source.createdBy ?? source.author ?? source.user ?? source.owner;
  const likesRaw = Array.isArray(source.like) ? source.like : Array.isArray(source.likes) ? source.likes : [];
  const likeCount = Array.isArray(likesRaw) ? likesRaw.length : resolveNumber(likesRaw);
  const liked = Boolean(
    source.liked ??
      source.viewerHasLiked ??
      source.hasLiked ??
      (viewerId && Array.isArray(likesRaw)
        ? likesRaw.some(item => {
            if (!item) return false;
            if (typeof item === "string") {
              return item === viewerId;
            }
            if (typeof item === "object") {
              const candidate = item as Record<string, unknown>;
              const value = candidate.id ?? candidate._id ?? candidate.userId ?? candidate.studentId ?? candidate.email;
              return value ? String(value) === viewerId : false;
            }
            return false;
          })
        : false),
  );
  const commentsCount = resolveNumber(
    source.commentsCount ??
      source.commentCount ??
      (Array.isArray(source.comment) ? source.comment.length : undefined) ??
      (Array.isArray(source.comments) ? source.comments.length : undefined) ??
      0,
  );

  const postNormalized: Post = {
    id,
    content,
    author: normalizeAuthor(authorRaw),
    createdAt,
    likeCount,
    liked,
    commentsCount,
  };

  const commentsRaw = Array.isArray(source.comment) ? source.comment : Array.isArray(source.comments) ? source.comments : [];
  if (Array.isArray(commentsRaw)) {
    postNormalized.comments = commentsRaw.map(normalizeComment);
    postNormalized.commentsCount = commentsRaw.length;
  }

  return postNormalized;
}

function normalizeComment(comment: unknown): Comment {
  const source = comment as Record<string, unknown>;
  const id = String(source.id ?? source._id ?? source.commentId ?? source.uuid ?? crypto.randomUUID());
  const content = String(source.content ?? source.text ?? source.comment ?? "").trim();
  const createdAt = formatDate(source.createdAt ?? source.created_at ?? source.timestamp ?? Date.now());
  const authorRaw = source.createdBy ?? source.author ?? source.user ?? source.owner;

  return {
    id,
    content,
    createdAt,
    author: normalizeAuthor(authorRaw),
  };
}

function normalizeAuthor(author: unknown): Author {
  if (!author || typeof author !== "object") {
    return {
      id: "unknown",
      name: "ไม่ระบุผู้เขียน",
      avatarUrl: null,
    };
  }

  const source = author as Record<string, unknown>;
  const id = String(source.id ?? source._id ?? source.userId ?? source.studentId ?? source.email ?? crypto.randomUUID());
  const name =
    String(
      source.name ??
        source.fullName ??
        source.displayName ??
        `${source.firstname ?? ""} ${source.lastname ?? ""}` ??
        source.email ??
        "ไม่ระบุผู้เขียน",
    )
      .trim()
      .replace(/\s+/g, " ") || "ไม่ระบุผู้เขียน";

  const normalized: Author = {
    id,
    name,
  };

  if (typeof source.avatarUrl === "string") normalized.avatarUrl = source.avatarUrl;
  if (typeof source.program === "string") normalized.program = source.program;
  if (typeof source.year === "number") normalized.year = source.year;

  return normalized;
}

function resolveNumber(input: unknown): number {
  if (typeof input === "number" && Number.isFinite(input)) return input;
  if (Array.isArray(input)) return input.length;
  if (input && typeof input === "object" && "count" in input && typeof (input as { count: unknown }).count === "number") {
    return (input as { count: number }).count;
  }
  const parsed = Number(input);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDate(candidate: unknown) {
  const value = typeof candidate === "number" ? candidate : Date.parse(String(candidate));
  if (Number.isNaN(value)) {
    return new Date().toISOString();
  }
  return new Date(value).toISOString();
}
