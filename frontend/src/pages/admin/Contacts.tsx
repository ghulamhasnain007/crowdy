import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import { dateTime } from "../../format";
import type { ContactItem } from "../../types";

export default function Contacts() {
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.contacts({ q: search || undefined })
      .then((res) => setContacts(res.items))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div>
      <div className="page-head" style={{ marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontSize: "1.8rem" }}>Customer 360 Directory</h1>
          <p className="muted">Unified customer database consolidating inquiries, leads, deals, and activities</p>
        </div>
      </div>

      <div style={{ marginBottom: "1.2rem" }}>
        <input
          type="search"
          placeholder="Search by name, email, phone, or company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: "320px", padding: "0.5rem" }}
        />
      </div>

      {loading ? (
        <p className="muted">Loading contacts...</p>
      ) : contacts.length === 0 ? (
        <p className="muted">No contacts found.</p>
      ) : (
        <table className="table" style={{ width: "100%", background: "#fff", border: "1px solid #e2e8f0", borderRadius: "8px" }}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Company</th>
              <th>Status</th>
              <th>Created</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 600 }}>{c.full_name}</td>
                <td>{c.email}</td>
                <td>{c.phone}</td>
                <td>{c.company_name || "—"}</td>
                <td><span className="pill ok" style={{ textTransform: "capitalize" }}>{c.status}</span></td>
                <td>{dateTime(c.created_at)}</td>
                <td>
                  <Link to={`/admin/contacts/${c.id}`} className="small">Customer 360 &rarr;</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
