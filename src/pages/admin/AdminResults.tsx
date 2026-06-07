import { useState } from 'react';
import { Plus, Edit2, Trash2, X, Check, Eye, EyeOff, Send } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import { useData } from '@/contexts/DataContext';
import { generateId } from '@/lib/storage';
import { toast } from 'sonner';
import type { Result, ResultEntry } from '@/types';

export default function AdminResults() {
  const { data, saveResult, deleteResult, toggleResultPublished } = useData();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Result | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    studentName_bn: '', studentName_en: '', classId: '', roll: '', entries: [] as ResultEntry[],
  });

  // Publish modal state
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishClassId, setPublishClassId] = useState('');
  const [publishing, setPublishing] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setForm({ studentName_bn: '', studentName_en: '', classId: '', roll: '', entries: [] });
    setShowForm(true);
  };
  const openEdit = (r: Result) => {
    setEditing(r);
    setForm({
      studentName_bn: r.studentName_bn, studentName_en: r.studentName_en,
      classId: r.classId, roll: r.roll,
      entries: r.entries.map(e => ({ ...e })),
    });
    setShowForm(true);
  };

  // Entry management — marks stored as string internally for free typing
  const addEntry = () =>
    setForm(p => ({ ...p, entries: [...p.entries, { subject: '', marks: '' as unknown as number, totalMarks: 100 }] }));
  const removeEntry = (i: number) =>
    setForm(p => ({ ...p, entries: p.entries.filter((_, idx) => idx !== i) }));
  const updateEntry = (i: number, field: keyof ResultEntry, value: string | number) =>
    setForm(p => ({
      ...p,
      entries: p.entries.map((e, idx) =>
        idx === i ? { ...e, [field]: field === 'subject' ? value : value } : e
      ),
    }));

  const handleSave = async () => {
    if (!form.studentName_bn || !form.classId || !form.roll) {
      toast.error('Required fields missing');
      return;
    }
    const cls = data.classes.find(c => c.id === form.classId);
    // Normalise marks: treat empty string as 0
    const normalisedEntries: ResultEntry[] = form.entries.map(e => ({
      subject: e.subject,
      marks: e.marks === ('' as unknown as number) ? 0 : Number(e.marks),
      totalMarks: e.totalMarks === ('' as unknown as number) ? 100 : Number(e.totalMarks),
    }));
    const result: Result = {
      studentName_bn: form.studentName_bn,
      studentName_en: form.studentName_en,
      classId: form.classId,
      className: cls?.name_bn || '',
      roll: form.roll,
      entries: normalisedEntries,
      id: editing?.id || generateId(),
      // Always save as draft (unpublished) unless it was already published and being edited
      published: editing ? editing.published : false,
      createdAt: editing?.createdAt || new Date().toISOString(),
    };
    setSaving(true);
    try {
      await saveResult(result, !!editing);
      toast.success(editing ? 'Result updated' : 'Result saved as draft');
      setShowForm(false);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // Per-row toggle (publish / unpublish individual result)
  const handleTogglePublish = async (id: string, current: boolean) => {
    try {
      await toggleResultPublished(id, !current);
      toast.success(!current ? 'Published' : 'Unpublished');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this result?')) return;
    try {
      await deleteResult(id);
      toast.success('Deleted');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  // Bulk publish: all unpublished results for selected class
  const unpublishedForClass = publishClassId
    ? data.results.filter(r => r.classId === publishClassId && !r.published)
    : [];

  const handleBulkPublish = async () => {
    if (!publishClassId || unpublishedForClass.length === 0) return;
    setPublishing(true);
    try {
      await Promise.all(unpublishedForClass.map(r => toggleResultPublished(r.id, true)));
      const cls = data.classes.find(c => c.id === publishClassId);
      toast.success(`Published ${unpublishedForClass.length} results for ${cls?.name_bn || 'selected class'}`);
      setShowPublishModal(false);
      setPublishClassId('');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Publish failed');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-xl font-bold">Results</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setPublishClassId(''); setShowPublishModal(true); }}
              className="flex items-center gap-1.5 py-2.5 px-4 text-sm font-semibold rounded-xl border-2 border-primary text-primary hover:bg-primary hover:text-white transition-all"
            >
              <Send size={15} /> Publish Results
            </button>
            <button onClick={openAdd} className="btn-primary text-sm py-2.5 px-4">
              <Plus size={16} /> Add Result
            </button>
          </div>
        </div>

        {/* Add / Edit Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="p-5 border-b border-border flex items-center justify-between sticky top-0 bg-white z-10">
                <h3 className="font-bold">{editing ? 'Edit Result' : 'Add Result'}</h3>
                <button onClick={() => setShowForm(false)} className="p-1.5 hover:bg-secondary rounded-lg">
                  <X size={18} />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label-base">শিক্ষার্থীর নাম (বাংলা)*</label>
                    <input
                      value={form.studentName_bn}
                      onChange={e => setForm(p => ({ ...p, studentName_bn: e.target.value }))}
                      className="input-base"
                    />
                  </div>
                  <div>
                    <label className="label-base">Student Name (EN)</label>
                    <input
                      value={form.studentName_en}
                      onChange={e => setForm(p => ({ ...p, studentName_en: e.target.value }))}
                      className="input-base"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label-base">ক্লাস *</label>
                    <select
                      value={form.classId}
                      onChange={e => setForm(p => ({ ...p, classId: e.target.value }))}
                      className="input-base"
                    >
                      <option value="">-- ক্লাস নির্বাচন --</option>
                      {[...data.classes].sort((a, b) => a.order - b.order).map(c => (
                        <option key={c.id} value={c.id}>{c.name_bn}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label-base">রোল নম্বর *</label>
                    <input
                      value={form.roll}
                      onChange={e => setForm(p => ({ ...p, roll: e.target.value }))}
                      className="input-base"
                    />
                  </div>
                </div>

                {/* Subject entries */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="label-base mb-0">বিষয় ও নম্বর</label>
                    <button
                      onClick={addEntry}
                      className="text-xs text-primary flex items-center gap-1 font-semibold hover:underline"
                    >
                      <Plus size={13} /> বিষয় যোগ করুন
                    </button>
                  </div>
                  <div className="space-y-2">
                    {form.entries.map((entry, i) => (
                      <div key={i} className="flex flex-col sm:flex-row gap-2">
                        {/* Subject — full width on mobile, flex-1 on desktop */}
                        <input
                          placeholder="বিষয়ের নাম লিখুন"
                          value={entry.subject}
                          onChange={e => updateEntry(i, 'subject', e.target.value)}
                          className="input-base w-full sm:flex-1 min-w-0"
                        />
                        <div className="flex gap-2 items-center">
                          <input
                            type="number"
                            placeholder="নম্বর"
                            value={entry.marks === 0 && entry.marks.toString() === '0' ? '' : entry.marks}
                            onChange={e => updateEntry(i, 'marks', e.target.value === '' ? ('' as unknown as number) : Number(e.target.value))}
                            className="input-base w-24 shrink-0"
                            min={0}
                          />
                          <input
                            type="number"
                            placeholder="পূর্ণমান"
                            value={entry.totalMarks === 0 ? '' : entry.totalMarks}
                            onChange={e => updateEntry(i, 'totalMarks', e.target.value === '' ? ('' as unknown as number) : Number(e.target.value))}
                            className="input-base w-24 shrink-0"
                            min={1}
                          />
                          <button
                            onClick={() => removeEntry(i)}
                            className="p-2 text-destructive hover:bg-red-50 rounded-lg shrink-0"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                    {form.entries.length === 0 && (
                      <p className="text-sm text-muted-foreground py-3 text-center bg-secondary rounded-lg">
                        বিষয় যোগ করুন
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-xs text-muted-foreground bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
                  ⚠ নতুন ফলাফল ড্রাফট হিসেবে সংরক্ষিত হবে। "Publish Results" বাটন থেকে প্রকাশ করুন।
                </p>

                <div className="flex gap-3 pt-2">
                  <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 disabled:opacity-60">
                    <Check size={15} /> {saving ? 'Saving...' : editing ? 'Update' : 'Save Draft'}
                  </button>
                  <button onClick={() => setShowForm(false)} className="btn-outline flex-1">Cancel</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Publish Results Modal */}
        {showPublishModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
              <div className="p-5 border-b border-border flex items-center justify-between">
                <h3 className="font-bold flex items-center gap-2">
                  <Send size={17} className="text-primary" /> Publish Results
                </h3>
                <button onClick={() => setShowPublishModal(false)} className="p-1.5 hover:bg-secondary rounded-lg">
                  <X size={18} />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="label-base">ক্লাস নির্বাচন করুন</label>
                  <select
                    value={publishClassId}
                    onChange={e => setPublishClassId(e.target.value)}
                    className="input-base"
                  >
                    <option value="">-- ক্লাস নির্বাচন --</option>
                    {[...data.classes].sort((a, b) => a.order - b.order).map(c => (
                      <option key={c.id} value={c.id}>{c.name_bn}</option>
                    ))}
                  </select>
                </div>

                {publishClassId && (
                  <div className="rounded-xl border border-border overflow-hidden">
                    <div className="bg-secondary px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Unpublished results for this class ({unpublishedForClass.length})
                    </div>
                    {unpublishedForClass.length === 0 ? (
                      <p className="px-4 py-4 text-sm text-muted-foreground text-center">
                        এই ক্লাসে কোনো অপ্রকাশিত ফলাফল নেই।
                      </p>
                    ) : (
                      <ul className="divide-y divide-border max-h-48 overflow-y-auto">
                        {unpublishedForClass.map(r => (
                          <li key={r.id} className="px-4 py-3 flex items-center justify-between text-sm">
                            <span className="font-medium text-foreground">{r.studentName_bn}</span>
                            <span className="text-muted-foreground">রোল: {r.roll}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <div className="flex gap-3 pt-1">
                  <button
                    onClick={handleBulkPublish}
                    disabled={publishing || !publishClassId || unpublishedForClass.length === 0}
                    className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send size={15} />
                    {publishing ? 'Publishing...' : `Publish ${unpublishedForClass.length > 0 ? `(${unpublishedForClass.length})` : ''}`}
                  </button>
                  <button
                    onClick={() => { setShowPublishModal(false); setPublishClassId(''); }}
                    className="btn-outline flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Results Table */}
        <div className="card-base overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Student</th>
                  <th className="text-left px-5 py-3 font-semibold">Class</th>
                  <th className="text-left px-5 py-3 font-semibold">Roll</th>
                  <th className="text-center px-5 py-3 font-semibold">Status</th>
                  <th className="text-right px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.results.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-muted-foreground">No results added</td>
                  </tr>
                ) : data.results.map(r => (
                  <tr key={r.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="px-5 py-4 font-medium">{r.studentName_bn}</td>
                    <td className="px-5 py-4 text-muted-foreground">{r.className}</td>
                    <td className="px-5 py-4">{r.roll}</td>
                    <td className="px-5 py-4 text-center">
                      <span className={r.published ? 'badge-green' : 'badge-yellow'}>
                        {r.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleTogglePublish(r.id, r.published)}
                          className="p-1.5 hover:bg-secondary rounded-lg"
                          title={r.published ? 'Unpublish' : 'Publish'}
                        >
                          {r.published
                            ? <EyeOff size={15} className="text-muted-foreground" />
                            : <Eye size={15} className="text-primary" />}
                        </button>
                        <button
                          onClick={() => openEdit(r)}
                          className="p-1.5 hover:bg-secondary rounded-lg"
                        >
                          <Edit2 size={15} className="text-primary" />
                        </button>
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="p-1.5 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 size={15} className="text-destructive" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
