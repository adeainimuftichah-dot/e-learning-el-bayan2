/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, CheckSquare, Check, Calendar, FileText } from 'lucide-react';
import { Tugas, MataPelajaran, Kelas, User, isGuruForKitab } from '../../types';

interface TugasFormModalProps {
  tugasToEdit?: Tugas | null;
  kitabList: MataPelajaran[];
  kelasList: Kelas[];
  currentUser: User;
  onSave: (tugas: Tugas) => void;
  onClose: () => void;
}

export const TugasFormModal: React.FC<TugasFormModalProps> = ({
  tugasToEdit,
  kitabList,
  kelasList,
  currentUser,
  onSave,
  onClose,
}) => {
  // Only subjects this teacher teaches:
  const allowedKitab =
    currentUser.role === 'guru'
      ? kitabList.filter((k) => isGuruForKitab(currentUser, k))
      : kitabList;
  const availableKitab = allowedKitab.length > 0 ? allowedKitab : kitabList;

  const [judul, setJudul] = useState(tugasToEdit?.judul || '');
  const [mapelId, setMapelId] = useState(
    tugasToEdit?.mapelId && availableKitab.some((k) => k.id === tugasToEdit.mapelId)
      ? tugasToEdit.mapelId
      : availableKitab[0]?.id || ''
  );
  const [kelasId, setKelasId] = useState(tugasToEdit?.kelasId || kelasList[0]?.id || '');
  const [deskripsi, setDeskripsi] = useState(tugasToEdit?.deskripsi || '');
  const [instruksi, setInstruksi] = useState(tugasToEdit?.instruksiSetoran || '');
  const [batasWaktu, setBatasWaktu] = useState(
    tugasToEdit?.batasWaktu
      ? tugasToEdit.batasWaktu.substring(0, 16)
      : '2026-11-20T23:59'
  );
  const [bobotNilai, setBobotNilai] = useState<number>(tugasToEdit?.bobotNilai || 20);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim()) return;

    const selectedKitab =
      availableKitab.find((k) => k.id === mapelId) ||
      kitabList.find((k) => k.id === mapelId);
    const selectedKelas = kelasList.find((k) => k.id === kelasId);

    const newTugas: Tugas = {
      id: tugasToEdit ? tugasToEdit.id : `tgs-${Date.now()}`,
      judul,
      deskripsi,
      instruksiSetoran: instruksi,
      mapelId,
      mapelNama: selectedKitab?.namaKitab || 'Kitab',
      kelasId,
      kelasNama: selectedKelas?.nama || 'Kelas',
      semester: selectedKelas?.semester,
      guruId: currentUser.role === 'admin' ? (selectedKitab?.guruId || currentUser.id) : currentUser.id,
      guruNama: currentUser.role === 'admin' ? (selectedKitab?.guruNama || currentUser.nama) : currentUser.nama,
      batasWaktu: batasWaktu,
      tanggalDibuat: tugasToEdit?.tanggalDibuat || new Date().toISOString().split('T')[0],
      bobotNilai: Number(bobotNilai),
      status: 'aktif',
    };

    onSave(newTugas);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-sky-950 text-white flex items-center justify-between border-b border-sky-900">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-teal-400" />
            <h3 className="text-sm font-bold">
              {tugasToEdit ? 'Sunting Tugas Pembelajaran' : 'Buat Tugas / Setoran Baru'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-sky-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Tugas / Setoran <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Setoran Hafalan Kitab Jurumiyah Bab I'rab"
              className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 text-slate-800 font-medium"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Mata Pelajaran / Kitab <span className="text-rose-500">*</span>
                </label>
                {currentUser.role === 'guru' && (
                  <span className="text-[10px] bg-teal-100 text-teal-850 font-bold px-1.5 py-0.2 rounded">
                    Khusus Mapel Diampu
                  </span>
                )}
              </div>
              <select
                value={mapelId}
                onChange={(e) => setMapelId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-medium"
              >
                {availableKitab.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.namaKitab} ({k.kategori})
                  </option>
                ))}
              </select>
              {currentUser.role === 'guru' && (
                <p className="text-[10px] text-teal-700 mt-1 font-medium">
                  Sebagai Ustadz, Anda hanya dapat mengelola tugas untuk kitab yang Anda ampu: <strong>{availableKitab.map((k) => k.namaKitab).join(', ')}</strong>.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sasaran Kelas Santri <span className="text-rose-500">*</span>
              </label>
              <select
                value={kelasId}
                onChange={(e) => setKelasId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              >
                {kelasList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.semester ? `${k.semester} — ` : ''}{k.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Batas Waktu Pengumpulan <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={batasWaktu}
                onChange={(e) => setBatasWaktu(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bobot Nilai (%)
              </label>
              <input
                type="number"
                min="5"
                max="50"
                value={bobotNilai}
                onChange={(e) => setBobotNilai(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deskripsi & Rincian Tugas <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Jelaskan instruksi tugas, bab kitab yang wajib dikerjakan atau dihafal..."
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Petunjuk Format Pengumpulan (Opsional)
            </label>
            <input
              type="text"
              value={instruksi}
              onChange={(e) => setInstruksi(e.target.value)}
              placeholder="Contoh: Format file rekaman audio MP3 atau tulisan tangan PDF"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
            />
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold bg-sky-800 hover:bg-sky-900 text-white rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{tugasToEdit ? 'Simpan Perubahan' : 'Terbitkan Tugas'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
