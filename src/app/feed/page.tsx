"use client";
import React, { useState, useCallback, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";

const API_KEY = "75dd70c2713965bf162297b9c452590117334c2ed5fb9930ba62497177f71d88";
const API_URL = "/api/classroom/status";
const CURRENT_USER_ID = "68e35fd3482a1891a23169a7";

export default function ClassroomPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: string; text: string } | null>(null);
  const router = useRouter();

  const token = useMemo(() => {
    if (typeof window !== "undefined") return localStorage.getItem("token");
    return null;
  }, []);

  useEffect(() => {
    if (!token) router.push("/login");
  }, [token, router]);

  const authHeaders = useMemo(
    () => ({
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "X-API-Key": API_KEY,
    }),
    [token]
  );

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(API_URL, { headers: authHeaders });
      const data = await res.json();
      const postsArray =
        Array.isArray(data?.data) || Array.isArray(data) ? data.data || data : [];
      const formatted = postsArray
        .slice()
        .reverse()
        .map((p: any) => ({
          id: p._id,
          content: p.content,
          createdBy: p.createdBy || { _id: "unknown", email: "ไม่ทราบผู้ใช้" },
          createdAt: p.createdAt,
          like: Array.isArray(p.like) ? p.like : [],
          comment: Array.isArray(p.comment) ? p.comment : [],
        }));
      setPosts(formatted);
      setMessage({ type: "success", text: "โหลดโพสต์สำเร็จ" });
    } catch (err) {
      console.error("Fetch error:", err);
      setMessage({ type: "error", text: "โหลดโพสต์ไม่สำเร็จ" });
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    if (token) fetchPosts();
  }, [fetchPosts, token]);

  const handleLike = useCallback(
    async (statusId: string) => {
      try {
        const targetPost = posts.find((p) => p.id === statusId);
        const hasLiked = (targetPost?.like || []).some((l: any) => l._id === CURRENT_USER_ID);
        const res = await fetch("/api/classroom/like", {
          method: hasLiked ? "DELETE" : "POST",
          headers: authHeaders,
          body: JSON.stringify({ statusId }),
        });
        if (!res.ok) throw new Error("Like update failed");
        fetchPosts();
      } catch (err) {
        console.error("handleLike error:", err);
        setMessage({ type: "error", text: "ไม่สามารถอัปเดตสถานะถูกใจได้" });
      }
    },
    [authHeaders, fetchPosts, posts]
  );

  const handleComment = useCallback(
    async (statusId: string, content: string) => {
      try {
        const res = await fetch("/api/classroom/comment", {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ content, statusId }),
        });
        if (!res.ok) throw new Error("คอมเมนต์ไม่สำเร็จ");
        fetchPosts();
      } catch (err) {
        console.error(err);
        setMessage({ type: "error", text: "ไม่สามารถคอมเมนต์ได้" });
      }
    },
    [authHeaders, fetchPosts]
  );

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/login");
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>📢 Status Manager</h1>
        <div>
          <button style={styles.navBtn} onClick={() => router.push("/post")}>
            ➕ สร้างโพสต์
          </button>
          <button style={styles.navBtn} onClick={handleLogout}>
            🚪 ออกจากระบบ
          </button>
        </div>
      </div>

      {message && (
        <div
          style={{
            color: message.type === "success" ? "green" : "red",
            textAlign: "center",
            marginBottom: "10px",
          }}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <p style={styles.center}>กำลังโหลดโพสต์...</p>
      ) : (
        <StatusFeedInline
          posts={posts}
          currentUserId={CURRENT_USER_ID}
          onLike={handleLike}
          onComment={handleComment}
        />
      )}
    </div>
  );
}

/** ======= COMPONENTS ======= */
function StatusFeedInline({ posts, currentUserId, onLike, onComment }: any) {
  return (
    <div>
      {posts.length === 0 && <p style={styles.center}>ยังไม่มีโพสต์</p>}
      {posts.map((p: any) => (
        <PostItem
          key={p.id}
          post={p}
          currentUserId={currentUserId}
          onLike={onLike}
          onComment={onComment}
        />
      ))}
    </div>
  );
}

function PostItem({ post, currentUserId, onLike, onComment }: any) {
  const [text, setText] = useState("");
  const liked = (post.like || []).some((l: any) => l._id === currentUserId);
  const likesCount = post.like?.length ?? 0;

  return (
    <div style={styles.card}>
      <div style={styles.postHeader}>
        <b>{post.createdBy?.email || "User"}</b>
        <span style={{ color: "#888" }}>
          {" "}
          • {new Date(post.createdAt).toLocaleString()}
        </span>
      </div>
      <p style={styles.content}>{post.content}</p>

      <div style={styles.actions}>
        <button style={styles.likeBtn} onClick={() => onLike(post.id)}>
          {liked ? "💙 Unlike" : "🤍 Like"} ({likesCount})
        </button>
      </div>

      <div style={styles.commentSection}>
        <input
          style={styles.commentInput}
          placeholder="พิมพ์คอมเมนต์..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          style={styles.commentBtn}
          onClick={() => {
            const v = text.trim();
            if (!v) return;
            onComment(post.id, v);
            setText("");
          }}
        >
          💬 ส่ง
        </button>
      </div>

      <ul style={styles.commentList}>
        {(post.comment || []).map((c: any, i: number) => (
          <li key={c._id || i} style={styles.commentItem}>
            <b>{c?.createdBy?.email || "ผู้ใช้"}</b>{" "}
            <span style={{ color: "#999" }}>
              {c?.createdAt ? ` • ${new Date(c.createdAt).toLocaleString()}` : ""}
            </span>
            <div>{c.content}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** ======= STYLES ======= */
const styles: Record<string, React.CSSProperties> = {
  container: {
    backgroundColor: "#f8f9fa",
    minHeight: "100vh",
    padding: "20px",
    maxWidth: "700px",
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  },
  title: {
    fontSize: "22px",
    fontWeight: "600",
    color: "#333",
  },
  navBtn: {
    marginLeft: "8px",
    padding: "8px 14px",
    backgroundColor: "#007bff",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  card: {
    background: "white",
    borderRadius: "12px",
    padding: "15px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
    marginBottom: "15px",
  },
  postHeader: {
    marginBottom: "6px",
  },
  content: {
    fontSize: "15px",
    marginBottom: "10px",
  },
  actions: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginBottom: "10px",
  },
  likeBtn: {
    background: "#e7f1ff",
    border: "none",
    padding: "6px 12px",
    borderRadius: "8px",
    cursor: "pointer",
  },
  commentSection: {
    display: "flex",
    gap: "8px",
    marginBottom: "10px",
  },
  commentInput: {
    flex: 1,
    borderRadius: "8px",
    border: "1px solid #ccc",
    padding: "8px",
  },
  commentBtn: {
    backgroundColor: "#28a745",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "8px 12px",
    cursor: "pointer",
  },
  commentList: {
    listStyle: "none",
    padding: 0,
    marginTop: "8px",
  },
  commentItem: {
    background: "#f3f3f3",
    padding: "6px 8px",
    borderRadius: "6px",
    marginBottom: "6px",
  },
  center: {
    textAlign: "center",
    color: "#555",
  },
};
