import React, { useEffect, useState } from 'react';
import adminApi from '../adminApi';

const SUBJECTS = ['English', 'Science', 'Mathematics', 'Reasoning', 'Syllabus', 'Other'];

const AdminMaterials = () => {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ classLevel: '6', subject: 'English', title: '', description: '' });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => adminApi.get('/admin/materials').then((res) => setRows(res.data.data));
  useEffect(() => { load().catch(console.error); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!file) return alert('Choose a file to upload');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      for (const [k, v] of Object.entries(form)) fd.append(k, v);
      await adminApi.post('/admin/materials', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm({ ...form, title: '', description: '' });
      setFile(null);
      e.target.reset();
      await load();
      alert('✅ Material uploaded');
    } catch (err) {
      alert(err.response?.data?.message || 'Upload failed');
    } finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this material?')) return;
    await adminApi.delete(`/admin/materials/${id}`);
    await load();
  };

  const [edit, setEdit] = useState(null);

  const saveEdit = async () => {
    setBusy(true);
    try {
      await adminApi.patch(`/admin/materials/${edit.id}`, {
        title: edit.title,
        description: edit.description,
        classLevel: edit.class_level,
        subject: edit.subject,
      });
      setEdit(null);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Update failed');
    } finally { setBusy(false); }
  };

  return (
    <>
      <div className="adm-header">
        <div><h2>Study Materials</h2><div className="sub">Files students see in their dashboard</div></div>
      </div>

      <form className="adm-panel" onSubmit={submit}>
        <h3>Upload new material</h3>
        <div className="adm-field-grid">
          <div className="adm-field">
            <label>Class</label>
            <select value={form.classLevel} onChange={(e) => setForm({ ...form, classLevel: e.target.value })}>
              {['6', '7', '8', '9'].map((c) => <option key={c} value={c}>Class {c}</option>)}
            </select>
          </div>
          <div className="adm-field">
            <label>Subject</label>
            <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
              {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="adm-field">
            <label>Title</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Class 6 Maths — Chapter 1 Notes" />
          </div>
          <div className="adm-field">
            <label>Description (optional)</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="adm-field">
            <label>File (PDF / image, max 50 MB)</label>
            <input type="file" accept="application/pdf,image/*" onChange={(e) => setFile(e.target.files[0])} />
          </div>
        </div>
        <button className="adm-btn" style={{ marginTop: 14 }} disabled={busy}>{busy ? 'Uploading…' : '⬆ Upload material'}</button>
      </form>

      <div className="adm-panel adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Class</th><th>Subject</th><th>Title</th><th>Size</th><th>Added</th><th></th></tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td>Class {m.class_level}</td>
                <td>{m.subject}</td>
                <td><a href={m.file_url} target="_blank" rel="noreferrer">{m.title}</a></td>
                <td>{m.file_size || '—'}</td>
                <td>{new Date(m.created_at).toLocaleDateString('en-IN')}</td>
                <td style={{ display: 'flex', gap: 8 }}>
                  <button className="adm-btn ghost" onClick={() => setEdit({ ...m })}>Edit</button>
                  <button className="adm-btn danger" onClick={() => remove(m.id)}>Delete</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="6" style={{ textAlign: 'center', color: '#94a3b8' }}>Nothing uploaded yet — students currently see only the built-in syllabus PDFs</td></tr>}
          </tbody>
        </table>
      </div>

      {edit && (
        <div className="adm-modal-back" onClick={() => setEdit(null)}>
          <div className="adm-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h3>Edit material</h3>
            <div className="adm-field-grid" style={{ gridTemplateColumns: '1fr' }}>
              <div className="adm-field"><label>Title</label>
                <input value={edit.title || ''} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></div>
              <div className="adm-field"><label>Description</label>
                <input value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
              <div className="adm-field"><label>Class</label>
                <select value={edit.class_level || ''} onChange={(e) => setEdit({ ...edit, class_level: e.target.value })}>
                  {['6', '7', '8', '9'].map((c) => <option key={c} value={c}>Class {c}</option>)}
                </select></div>
              <div className="adm-field"><label>Subject</label>
                <select value={edit.subject || ''} onChange={(e) => setEdit({ ...edit, subject: e.target.value })}>
                  {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
                </select></div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="adm-btn" onClick={saveEdit} disabled={busy}>💾 Save</button>
              <button className="adm-btn ghost" onClick={() => setEdit(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminMaterials;
