// src/app/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { apiRequest, ApiError, MissingApiConfigError } from "@/lib/api";
import { getCurrentUser, login, logout } from "@/lib/auth";

export type LoginActionState = {
  error?: string;
};

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "").trim();

  if (!email || !password) {
    return { error: "กรุณากรอกอีเมลและรหัสผ่าน" };
  }

  try {
    await login(email, password);
  } catch (error) {
    if (error instanceof MissingApiConfigError) {
      return { error: "ยังไม่ได้ตั้งค่า API_BASE_URL ในไฟล์ .env.local" };
    }
    const message = error instanceof Error ? error.message : "เข้าสู่ระบบไม่สำเร็จ";
    return { error: message || "เข้าสู่ระบบไม่สำเร็จ" };
  }

  redirect("/feed");
  return {};
}

export async function logoutAction() {
  await logout();
  revalidatePath("/");
  revalidatePath("/feed");
  revalidatePath("/members");
  redirect("/login");
}

export async function createPostAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const content = String(formData.get("content") || "").trim();
  if (!content) return;

  try {
    await apiRequest({
      path: "/status",
      method: "POST",
      body: { content },
    });
  } catch (error) {
    if (error instanceof MissingApiConfigError) {
      throw new Error("ยังไม่ได้ตั้งค่า API_BASE_URL ในไฟล์ .env.local");
    }
    if (error instanceof ApiError && error.status === 401) {
      redirect("/login");
    }
    throw error;
  }

  revalidatePath("/feed");
  revalidatePath("/");
}

export async function toggleLikeAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const postId = String(formData.get("postId") || "").trim();
  const likedRaw = String(formData.get("liked") || "").toLowerCase();
  const liked = likedRaw === "true" || likedRaw === "1";
  if (!postId) return;

  const method = liked ? "DELETE" : "POST";

  try {
    await apiRequest({
      path: "/like",
      method,
      body: { statusId: postId },
    });
  } catch (error) {
    if (error instanceof MissingApiConfigError) {
      throw new Error("ยังไม่ได้ตั้งค่า API_BASE_URL ในไฟล์ .env.local");
    }
    if (error instanceof ApiError && error.status === 401) {
      redirect("/login");
    }
    throw error;
  }

  revalidatePath("/feed");
  revalidatePath("/");
}

export async function addCommentAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const postId = String(formData.get("postId") || "").trim();
  const content = String(formData.get("comment") || "").trim();
  if (!postId || !content) return;

  try {
    await apiRequest({
      path: "/comment",
      method: "POST",
      body: { content, statusId: postId },
    });
  } catch (error) {
    if (error instanceof MissingApiConfigError) {
      throw new Error("ยังไม่ได้ตั้งค่า API_BASE_URL ในไฟล์ .env.local");
    }
    if (error instanceof ApiError && error.status === 401) {
      redirect("/login");
    }
    throw error;
  }

  revalidatePath("/feed");
  revalidatePath("/");
}
