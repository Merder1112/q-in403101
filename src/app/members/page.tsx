"use client";
import React, { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";

interface Student {
  _id: string;
  firstname: string;
  lastname: string;
  email: string;
  role: string;
  type: string;
  confirmed: boolean;
  image?: string;
  education?: {
    major: string;
    enrollmentYear: string;
    studentId: string;
    school?: {
      name: string;
      province: string;
      logo?: string;
    };
  };
}

export default function ClassroomData() {
  const [data, setData] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const router = useRouter();

  const API_KEY =
    "75dd70c2713965bf162297b9c452590117334c2ed5fb9930ba62497177f71d88";
  const API_URL = "/api/classroom/class/2023";

  const token = useMemo(() => {
    if (typeof window !== "undefined") return localStorage.getItem("token");
    return null;
  }, []);

  useEffect(() => {
    if (!token) router.push("/login");
  }, [token, router]);

  useEffect(() => {
    const fetchData = async () => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(API_URL, {
          headers: {
            "Content-Type": "application/json",
            "x-api-key": API_KEY,
            Authorization: `Bearer ${token}`,
          },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const json = await response.json();
        setData(json.data || []);
      } catch (err: any) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/login");
  };

  if (loading) return <div style={styles.center}>กำลังโหลดข้อมูล...</div>;
  if (error)
    return (
      <div style={styles.center}>
        <h2>เกิดข้อผิดพลาด</h2>
        <p>{error.message}</p>
      </div>
    );

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>รายชื่อนักเรียน ปีการศึกษา 2023</h1>
        <button onClick={handleLogout} style={styles.logoutBtn}>
          ออกจากระบบ
        </button>
      </div>

      <ul style={styles.list}>
        {data.map((student) => (
          <li key={student._id} style={styles.card}>
            <p>
              <b>ชื่อ:</b> {student.firstname} {student.lastname}
            </p>
            <p>
              <b>อีเมล:</b> {student.email}
            </p>
            <p>
              <b>สาขา:</b> {student.education?.major || "-"}
            </p>
            <p>
              <b>รหัสนักเรียน:</b> {student.education?.studentId || "-"}
            </p>
            <p>
              <b>โรงเรียน:</b> {student.education?.school?.name || "-"}
            </p>
            <p>
              <b>จังหวัด:</b> {student.education?.school?.province || "-"}
            </p>
            <p>
              <b>สถานะ:</b>{" "}
              <span
                style={{
                  color: student.confirmed ? "green" : "red",
                  fontWeight: "bold",
                }}
              >
                {student.confirmed ? "ยืนยันแล้ว" : "ยังไม่ยืนยัน"}
              </span>
            </p>
            <p>
              <b>ประเภท:</b>{" "}
              {student.type === "student" ? "นักเรียน" : student.type}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: "20px",
    backgroundColor: "#f5f6fa",
    minHeight: "100vh",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  },
  title: {
    fontSize: "22px",
    fontWeight: 600,
    color: "#333",
  },
  logoutBtn: {
    backgroundColor: "#ff4d4f",
    color: "#fff",
    border: "none",
    padding: "8px 16px",
    borderRadius: "6px",
    cursor: "pointer",
  },
  list: {
    listStyle: "none",
    padding: 0,
    margin: 0,
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "15px",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: "12px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
    padding: "15px",
    lineHeight: 1.6,
    color: "#333",
  },
  center: {
    textAlign: "center",
    marginTop: "50px",
  },
};
