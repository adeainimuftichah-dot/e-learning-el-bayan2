/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Building2, Plus, Edit2, Trash2, X, Users, BookOpen, Layers } from 'lucide-react';
import { Kelas, User, MataPelajaran, SEMESTER_LIST } from '../../types';

interface KelasManagementProps {
  kelasList: Kelas[];
  guruList?: User[];
  santriList?: User[];
  kitabList?: MataPelajaran[];
  onSaveKelas: (kelas: Kelas) => void;
  onDeleteKelas: (id: string) => void;
}

export const KelasManagement: React.FC<KelasManagementProps> = ({
  kelasList,
  guruList = [],
  santriList = [],
  kitabList = [],
  onSaveKelas,
  onDeleteKelas,
}) => {
  const [selectedSemesterFilter, setSelectedSemesterFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKelas, setEditingKelas] = useState<Kelas | null>(null);

  const [nama, setNama] = useState('');
  const [semester, setSemester] = useState<string>('Semester 1');
  const [tingkat, setTingkat] = useState<'Ula (Dasar)' | 'Wustho (Menengah)' | 'Ulya (Lanjutan)'>(
    'Ula (Dasar)'
  );
  const [waliKelas, setWaliKelas] = useState('');
  const [kapasitas, setKapasitas] = useState(30);
  const [tahunAjaran, setTahunAjaran] = useState('1446-1447 H / 2025-2026 M');
  const [selectedKitabIds, setSelectedKitabIds] = useState<string[]>([]);

  const inferTingkatFromSemester = (
    sem: string
  ): 'Ula (Dasar)' | 'Wustho (Menengah)' | 'Ulya (Lanjutan)' => {
    if (sem === 'Semester 1' || sem === 'Semester 2') return 'Ula (Dasar)';
    if (sem === 'Semester 3' || sem === 'Semester 4' || sem === 'Semester 5') {
      return 'Wustho (Menengah)';
    }
    return 'Ulya (Lanjutan)';
  };

  const handleOpenAdd = () => {
    setEditingKelas(null);
    const defaultSem =
      selectedSemesterFilter !== 'all' ? selectedSemesterFilter : 'Semester 1';
    setSemester(defaultSem);
    setNama(`Kelas ${defaultSem}`);
    setTingkat(inferTingkatFromSemester(defaultSem));
    setWaliKelas(guruList[0]?.nama || 'Ust. Ilham Matuf Muzaki');
    setKapasitas(30);
    setSelectedKitabIds(kitabList.slice(0, 4).map((k) => k.id));
    setIsModalOpen(true);
  };

  const handleOpenEdit = (kelas: Kelas) => {
    setEditingKelas(kelas);
    setNama(kelas.nama);
    setSemester(kelas.semester || 'Semester 1');
    setTingkat(kelas.tingkat);
    setWaliKelas(kelas.waliKelas);
    setKapasitas(kelas.kapasitas);
    setTahunAjaran(kelas.tahunAjaran);
    setSelectedKitabIds(kelas.kitabIds || []);
    setIsModalOpen(true);
  };

  const toggleKitabSelection = (kitabId: string) => {
    setSelectedKitabIds((prev) =>
      prev.includes(kitabId) ? prev.filter((id) => id !== kitabId) : [...prev, kitabId]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;

    const saved: Kelas = {
      id: editingKelas ? editingKelas.id : `kelas-${Date.now()}`,
      nama: nama.trim(),
      semester,
      tingkat,
      waliKelas,
      kapasitas: Number(kapasitas),
      tahunAjaran,
      kitabIds: selectedKitabIds,
    };

    onSaveKelas(saved);
    setIsModalOpen(false);
  };

  const sortedAndFilteredKelas = [...kelasList]
    .filter((k) => selectedSemesterFilter === 'all' || k.semester === selectedSemesterFilter)
    .sort((a, b) => {
      const idxA = SEMESTER_LIST.indexOf(a.semester as any);
      const idxB = SEMESTER_LIST.indexOf(b.semester as any);
      return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
    });

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-sky-800" />
              <span>Manajemen Kelas Belajar per Semester & Kurikulum Kitab</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap semester memiliki kelas belajar tersendiri beserta daftar kitab yang dipelajari. Santri hanya dapat mengakses materi & tugas sesuai kelas semesternya.
            </p>
          </div>

          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-sky-800 hover:bg-sky-900 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kelas Semester</span>
          </button>
        </div>

        {/* Semester Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-semibold mr-1 shrink-0 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Filter Semester:</span>
          </span>
          <button
            onClick={() => setSelectedSemesterFilter('all')}
            className={`px-3 py-1 rounded-lg font-semibold shrink-0 transition-all cursor-pointer ${
              selectedSemesterFilter === 'all'
                ? 'bg-sky-800 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Semua Semester ({kelasList.length})
          </button>
          {SEMESTER_LIST.map((sem) => (
            <button
              key={sem}
              onClick={() => setSelectedSemesterFilter(sem)}
              className={`px-3 py-1 rounded-lg font-semibold shrink-0 transition-all cursor-pointer ${
                selectedSemesterFilter === sem
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {sem}
            </button>
          ))}
        </div>
      </div>

      {sortedAndFilteredKelas.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-500">
          Belum ada kelas belajar untuk filter semester ini. Silakan klik "Tambah Kelas Semester".
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sortedAndFilteredKelas.map((k) => {
            const enrolledSantri = santriList.filter(
              (s) => s.kelasId === k.id || (!s.kelasId && s.semester === k.semester)
            );
            const assignedKitabs = kitabList.filter((ktb) => k.kitabIds?.includes(ktb.id));

            return (
              <div
                key={k.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-sky-300 p-5 shadow-xs space-y-4 flex flex-col justify-between transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold bg-teal-700 text-white px-2.5 py-0.5 rounded-full">
                        {k.semester || 'Semester 1'}
                      </span>
                      <span className="text-[10px] font-bold bg-sky-50 text-sky-800 px-2 py-0.5 rounded">
                        {k.tingkat}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono flex items-center gap-1 shrink-0">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {enrolledSantri.length}/{k.kapasitas}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{k.nama}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Wali Kelas: <strong>{k.waliKelas}</strong>
                    </p>
                    <p className="text-[11px] text-slate-400">Tahun Ajaran: {k.tahunAjaran}</p>
                  </div>

                  {/* Assigned Kitab Preview */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <BookOpen className="w-3 h-3 text-teal-700" />
                      <span>Kitab Dipelajari ({assignedKitabs.length})</span>
                    </p>
                    {assignedKitabs.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">
                        Belum ada kitab ditetapkan untuk kelas ini.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {assignedKitabs.map((ktb) => (
                          <span
                            key={ktb.id}
                            className="text-[10px] bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded"
                          >
                            {ktb.namaKitab}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-500">
                    {enrolledSantri.length > 0
                      ? `${enrolledSantri.length} Santri Terdaftar`
                      : 'Belum ada santri'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenEdit(k)}
                      className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Sunting Kelas"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Hapus kelas "${k.nama}"?`)) {
                          onDeleteKelas(k.id);
                        }
                      }}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Hapus Kelas"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-200">
            <div className="px-6 py-4 bg-sky-950 text-white flex items-center justify-between border-b border-sky-900">
              <h3 className="text-sm font-bold">
                {editingKelas ? 'Sunting Data Kelas & Semester' : 'Tambah Kelas Semester Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-sky-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Semester <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={semester}
                    onChange={(e) => {
                      const nextSem = e.target.value;
                      setSemester(nextSem);
                      if (!editingKelas) {
                        setTingkat(inferTingkatFromSemester(nextSem));
                        if (!nama || nama.startsWith('Kelas Semester')) {
                          setNama(`Kelas ${nextSem}`);
                        }
                      }
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-semibold"
                  >
                    {SEMESTER_LIST.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenjang / Marhalah
                  </label>
                  <select
                    value={tingkat}
                    onChange={(e) => setTingkat(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  >
                    <option value="Ula (Dasar)">Ula (Dasar)</option>
                    <option value="Wustho (Menengah)">Wustho (Menengah)</option>
                    <option value="Ulya (Lanjutan)">Ulya (Lanjutan)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Kelas & Halaqah <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Kelas Semester 5 (Wustho Lanjutan)"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Wali Kelas / Pembina
                </label>
                <input
                  type="text"
                  required
                  list="guru-options"
                  value={waliKelas}
                  onChange={(e) => setWaliKelas(e.target.value)}
                  placeholder="Pilih atau ketik nama Ustadz / Ustadzah..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                />
                <datalist id="guru-options">
                  {guruList.map((g) => (
                    <option key={g.id} value={g.nama}>
                      {g.nama} ({g.spesialisasi || 'Dewan Asatidz'})
                    </option>
                  ))}
                </datalist>
                {guruList.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {guruList.slice(0, 4).map((g) => (
                      <button
                        type="button"
                        key={g.id}
                        onClick={() => setWaliKelas(g.nama)}
                        className="text-[10px] bg-slate-100 hover:bg-sky-100 hover:text-sky-800 text-slate-600 px-2 py-0.5 rounded transition-colors"
                      >
                        {g.nama.split(',')[0]}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kapasitas Santri
                  </label>
                  <input
                    type="number"
                    value={kapasitas}
                    onChange={(e) => setKapasitas(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tahun Ajaran
                  </label>
                  <input
                    type="text"
                    value={tahunAjaran}
                    onChange={(e) => setTahunAjaran(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                  />
                </div>
              </div>

              {kitabList.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kitab / Pelajaran Khusus Kelas Ini ({selectedKitabIds.length} dipilih)
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                    {kitabList.map((ktb) => {
                      const checked = selectedKitabIds.includes(ktb.id);
                      return (
                        <label
                          key={ktb.id}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'bg-teal-50 border-teal-300 text-teal-900 font-semibold'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleKitabSelection(ktb.id)}
                            className="rounded text-teal-700 focus:ring-teal-500"
                          />
                          <span className="truncate">{ktb.namaKitab}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-sky-800 hover:bg-sky-900 text-white rounded-lg shadow-xs cursor-pointer"
                >
                  Simpan Kelas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
