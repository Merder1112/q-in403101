"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export default function PostStatusPage() {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  const API_URL = "/api/classroom/status";
  const API_KEY = "75dd70c2713965bf162297b9c452590117334c2ed5fb9930ba62497177f71d88";

  const token = useMemo(() => {
    if (typeof window !== "undefined") return localStorage.getItem("token");
    return null;
  }, []);

  useEffect(() => {
    if (!token) router.replace("/login");
  }, [token, router]);

  const handlePost = async () => {
    if (!token) {
      setMessage("⚠️ โปรดเข้าสู่ระบบก่อนโพสต์");
      return;
    }
    if (!content.trim()) {
      setMessage("⚠️ กรุณากรอกเนื้อหาโพสต์");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": API_KEY,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setMessage("✅ โพสต์สำเร็จ!");
        setTimeout(() => router.push("/feed"), 800);
      } else {
        setMessage(`❌ ไม่สำเร็จ: ${data.error || data.message || res.statusText}`);
      }
    } catch (err) {
      console.error(err);
      setMessage("⚠️ เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => router.push("/feed");

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>✏️ สร้างโพสต์ใหม่</h1>

        {message && (
          <p
            style={{
              textAlign: "center",
              color: message.startsWith("✅")
                ? "green"
                : message.startsWith("❌") || message.startsWith("⚠️")
                ? "red"
                : "black",
              fontWeight: 500,
            }}
          >
            {message}
          </p>
        )}

        <div style={{ marginBottom: "1rem" }}>
          <label style={styles.label}>เนื้อหาโพสต์</label>
          <textarea
            rows={5}
            placeholder="คุณกำลังคิดอะไรอยู่..."
            style={styles.textarea}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <div style={styles.counter}>ตัวอักษร: {content.length}</div>
        </div>

        <div style={styles.buttonRow}>
          <button
            onClick={handleCancel}
            disabled={loading}
            style={{
              ...styles.button,
              backgroundColor: "#e0e0e0",
              color: "#333",
            }}
          >
            ยกเลิก
          </button>

          <button
            onClick={handlePost}
            disabled={loading || !content.trim()}
            style={{
              ...styles.button,
              backgroundColor: "#007bff",
              color: "white",
              opacity: loading || !content.trim() ? 0.6 : 1,
            }}
          >
            {loading ? "กำลังโพสต์..." : "โพสต์"}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: "100vh",
    backgroundColor: "#f5f6fa",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: "15px",
    boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
    padding: "30px",
    width: "100%",
    maxWidth: "480px",
  },
  title: {
    fontSize: "24px",
    fontWeight: 600,
    textAlign: "center",
    marginBottom: "20px",
    color: "#333",
  },
  label: {
    display: "block",
    fontWeight: 500,
    color: "#555",
    marginBottom: "8px",
  },
  textarea: {
    width: "100%",
    padding: "12px",
    border: "1px solid #ccc",
    borderRadius: "10px",
    fontSize: "14px",
    resize: "none",
    outline: "none",
    transition: "border 0.2s",
  },
  counter: {
    textAlign: "right",
    fontSize: "12px",
    color: "#777",
    marginTop: "4px",
  },
  buttonRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: "10px",
    marginTop: "20px",
  },
  button: {
    flex: 1,
    border: "none",
    borderRadius: "8px",
    padding: "10px 0",
    fontWeight: 500,
    fontSize: "15px",
    cursor: "pointer",
    transition: "background 0.2s",
  },
};
