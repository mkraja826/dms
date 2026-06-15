import { useEffect, useState } from "react";
import {
  Calendar,
  CreditCard,
  FileText,
  LogOut,
  Search,
  Stethoscope,
  Users,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./index.css";

type Patient = {
  id: string;
  name: string;
  phone: string | null;
  gender: string | null;
  age: number | null;
  patient_code: string | null;
  created_at: string;
};

type Visit = {
  id: string;
  visit_date: string;
  doctor_notes: string | null;
  chief_complaint: string | null;
  diagnosis: string | null;
  next_appointment_date: string | null;
};

type FileItem = {
  id: string;
  file_type: string;
  file_url: string;
  file_name: string;
  created_at: string;
};

type Invoice = {
  id: string;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
  status: string;
  created_at: string;
};

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadPatients();
  }, [session]);

  async function login() {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) alert(error.message);
  }

  async function logout() {
    await supabase.auth.signOut();
    setSelectedPatient(null);
  }

  async function loadPatients() {
    const { data, error } = await supabase
      .from("patients")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) return alert(error.message);
    setPatients(data || []);
  }

  async function openPatient(patient: Patient) {
    setSelectedPatient(patient);

    const [visitRes, fileRes, invoiceRes] = await Promise.all([
      supabase
        .from("patient_visits")
        .select("*")
        .eq("patient_id", patient.id)
        .order("visit_date", { ascending: false }),

      supabase
        .from("files")
        .select("*")
        .eq("patient_id", patient.id)
        .order("created_at", { ascending: false }),

      supabase
        .from("invoices")
        .select("*")
        .eq("patient_id", patient.id)
        .order("created_at", { ascending: false }),
    ]);

    setVisits(visitRes.data || []);
    setFiles(fileRes.data || []);
    setInvoices(invoiceRes.data || []);
  }

  const filteredPatients = patients.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.phone?.toLowerCase().includes(q) ||
      p.patient_code?.toLowerCase().includes(q)
    );
  });

  const totalPatients = patients.length;
  const totalRevenue = invoices.reduce((sum, i) => sum + Number(i.paid_amount || 0), 0);
  const totalDue = invoices.reduce((sum, i) => sum + Number(i.due_amount || 0), 0);

  if (!session) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="logo">
            <Stethoscope size={34} />
          </div>
          <h1>DMS Dashboard</h1>
          <p>Owner / Doctor laptop access</p>

          <input
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button onClick={login}>Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <aside>
        <div className="brand">
          <Stethoscope />
          <div>
            <h2>DMS</h2>
            <span>Clinic Dashboard</span>
          </div>
        </div>

        <nav>
          <a className="active"><Users size={18} /> Patients</a>
          <a><Calendar size={18} /> Appointments</a>
          <a><CreditCard size={18} /> Billing</a>
          <a><FileText size={18} /> Reports</a>
        </nav>

        <button className="logout" onClick={logout}>
          <LogOut size={18} /> Logout
        </button>
      </aside>

      <main>
        <header>
          <div>
            <h1>Patient Records</h1>
            <p>Search, view history, photos, visits, and payments.</p>
          </div>
        </header>

        <section className="stats">
          <div className="stat-card">
            <span>Total Patients</span>
            <strong>{totalPatients}</strong>
          </div>
          <div className="stat-card">
            <span>Revenue Viewed</span>
            <strong>₹{totalRevenue}</strong>
          </div>
          <div className="stat-card">
            <span>Pending Due</span>
            <strong>₹{totalDue}</strong>
          </div>
          <div className="stat-card">
            <span>Selected Patient</span>
            <strong>{selectedPatient ? selectedPatient.name : "-"}</strong>
          </div>
        </section>

        <div className="layout">
          <section className="panel patient-list">
            <div className="search-box">
              <Search size={18} />
              <input
                placeholder="Search name, phone, patient code"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="list">
              {filteredPatients.map((patient) => (
                <button
                  key={patient.id}
                  className={`patient-row ${
                    selectedPatient?.id === patient.id ? "selected" : ""
                  }`}
                  onClick={() => openPatient(patient)}
                >
                  <div className="avatar">{patient.name?.[0] || "P"}</div>
                  <div>
                    <strong>{patient.name}</strong>
                    <span>{patient.phone || "No phone"} · {patient.gender || "No gender"}</span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="panel patient-detail">
            {!selectedPatient ? (
              <div className="empty">
                <Users size={42} />
                <h2>Select a patient</h2>
                <p>Open patient history, photos, X-rays, visits, and payments.</p>
              </div>
            ) : (
              <>
                <div className="patient-header">
                  <div className="avatar big">{selectedPatient.name?.[0] || "P"}</div>
                  <div>
                    <h2>{selectedPatient.name}</h2>
                    <p>
                      {selectedPatient.phone || "No phone"} · Age{" "}
                      {selectedPatient.age || "-"} · {selectedPatient.patient_code || "No code"}
                    </p>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="box">
                    <h3>Visits</h3>
                    {visits.length === 0 ? <p>No visits yet.</p> : null}
                    {visits.map((v) => (
                      <div className="timeline" key={v.id}>
                        <strong>{new Date(v.visit_date).toLocaleDateString()}</strong>
                        <p>{v.doctor_notes || v.chief_complaint || "Visit recorded"}</p>
                        {v.next_appointment_date ? (
                          <small>
                            Follow-up: {new Date(v.next_appointment_date).toLocaleDateString()}
                          </small>
                        ) : null}
                      </div>
                    ))}
                  </div>

                  <div className="box">
                    <h3>Billing</h3>
                    {invoices.length === 0 ? <p>No invoices yet.</p> : null}
                    {invoices.map((i) => (
                      <div className="invoice" key={i.id}>
                        <strong>₹{i.total_amount}</strong>
                        <span>Paid ₹{i.paid_amount} · Due ₹{i.due_amount}</span>
                        <small>{i.status}</small>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="box">
                  <h3>Files / Photos / X-rays</h3>
                  {files.length === 0 ? <p>No files uploaded yet.</p> : null}

                  <div className="file-grid">
                    {files.map((file) => (
                      <a
                        href={file.file_url}
                        target="_blank"
                        className="file-card"
                        key={file.id}
                      >
                        <span>{file.file_type}</span>
                        <strong>{file.file_name}</strong>
                      </a>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}