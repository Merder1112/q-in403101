"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Header() {
  const [hasToken, setHasToken] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    setHasToken(!!token);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setHasToken(false);
    router.push("/login");
  };

  return (
    <header style={styles.header}>
      <div style={styles.container}>
        <Link href="/" style={styles.brand}>
          IN403 ชุมชน
        </Link>
        <nav style={styles.nav}>
          <Link href="/feed" style={styles.link}>
            ฟีด
          </Link>
          <Link href="/members" style={styles.link}>
            สมาชิก
          </Link>
          <Link href="/post" style={styles.link}>
            โพสต์
          </Link>

          {hasToken ? (
            <button onClick={handleLogout} style={styles.logoutBtn}>
              ออกจากระบบ
            </button>
          ) : (
            <Link href="/login" style={styles.loginBtn}>
              เข้าสู่ระบบ
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    backgroundColor: "#007bff",
    color: "#fff",
    padding: "12px 0",
    marginBottom: "20px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
  },
  container: {
    maxWidth: "960px",
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0 20px",
  },
  brand: {
    fontWeight: 700,
    fontSize: "20px",
    color: "white",
    textDecoration: "none",
  },
  nav: {
    display: "flex",
    alignItems: "center",
    gap: "15px",
  },
  link: {
    color: "white",
    textDecoration: "none",
    fontSize: "15px",
  },
  logoutBtn: {
    backgroundColor: "#ff4d4f",
    border: "none",
    borderRadius: "5px",
    color: "#fff",
    padding: "6px 10px",
    cursor: "pointer",
  },
  loginBtn: {
    backgroundColor: "#28a745",
    borderRadius: "5px",
    padding: "6px 10px",
    color: "#fff",
    textDecoration: "none",
  },
};
