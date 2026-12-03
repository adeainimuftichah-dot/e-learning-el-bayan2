/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Upload, FileText, Video, BookOpen, AlertCircle, Check } from 'lucide-react';
import { Materi, MataPelajaran, Kelas, JenisMateri, User } from '../../types';

interface MateriFormModalProps {
  materiToEdit?: Materi | null;
  kitabList: MataPelajaran[];
  kelasList: Kelas[];
  currentUser: User;
  onSave: (materi: Materi) => void;
  onClose: () => void;
}

export const MateriFormModal: React.FC<MateriFormModalProps> = ({
  materiToEdit,
  kitabList,
  kelasList,
  currentUser,
  onSave,
  onClose,
}) => {
  const [judul, setJudul] = useState(materiToEdit?.judul || '');
  const [mapelId, setMapelId] = useState(materiToEdit?.mapelId || kitabList[0]?.id || '');
  const [kelasId, setKelasId] = useState(materiToEdit?.kelasId || kelasList[0]?.id || '');
  const [deskripsi, setDeskripsi] = useState(materiToEdit?.deskripsi || '');
  const [jenisMateri, setJenisMateri] = useState<JenisMateri>(materiToEdit?.jenisMateri || 'pdf');
  const [statusPublikasi, setStatusPublikasi] = useState<'publik' | 'draft'>(
    materiToEdit?.statusPublikasi || 'publik'
  );

  // File upload simulation & text fields
  const [fileName, setFileName] = useState(materiToEdit?.fileName || '');
  const [fileSize, setFileSize] = useState(materiToEdit?.fileSize || '');
  const [videoUrl, setVideoUrl] = useState(materiToEdit?.videoEmbedUrl || '');
  const [arabText, setArabText] = useState(materiToEdit?.arabText || '');
  const [terjemah, setTerjemah] = useState(materiToEdit?.terjemah || '');
  const [maknaPegon, setMaknaPegon] = useState(materiToEdit?.maknaPegon || '');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileName(file.name);
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      setFileSize(`${sizeMB} MB`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim()) return;

    const selectedKitab = kitabList.find((k) => k.id === mapelId);
    const selectedKelas = kelasList.find((k) => k.id === kelasId);

    const newMateri: Materi = {
      id: materiToEdit ? materiToEdit.id : `mat-${Date.now()}`,
      judul,
      mapelId,
      mapelNama: selectedKitab?.namaKitab || 'Kitab Pesantren',
      kelasId,
      kelasNama: selectedKelas?.nama || 'Kelas',
      semester: selectedKelas?.semester,
      guruId: currentUser.role === 'admin' ? (selectedKitab?.guruId || currentUser.id) : currentUser.id,
      guruNama: currentUser.role === 'admin' ? (selectedKitab?.guruNama || currentUser.nama) : currentUser.nama,
      deskripsi,
      jenisMateri,
      fileName: fileName || (jenisMateri === 'pdf' ? `${judul.replace(/\s+/g, '_')}.pdf` : undefined),
      fileSize: fileSize || (jenisMateri === 'pdf' ? '3.5 MB' : undefined),
      fileUrl: materiToEdit?.fileUrl || 'https://example.com/kitab-materi.pdf',
      videoEmbedUrl: videoUrl || (jenisMateri === 'video' ? 'https://www.youtube.com/embed/dQw4w9WgXcQ' : undefined),
      arabText,
      terjemah,
      maknaPegon,
      tanggalUnggah: materiToEdit?.tanggalUnggah || new Date().toISOString().split('T')[0],
      statusPublikasi,
      viewsCount: materiToEdit?.viewsCount || 0,
    };

    onSave(newMateri);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-sky-950 text-white flex items-center justify-between border-b border-sky-900">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-teal-400" />
            <h3 className="text-sm font-bold">
              {materiToEdit ? 'Sunting Materi Pembelajaran' : 'Unggah Materi Pembelajaran Baru'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-sky-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Materi Pembelajaran <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Bab Kalam dan Pembagian Isim, Fi'il, Huruf"
              className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 transition-all text-slate-800 font-medium"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mata Pelajaran / Kitab <span className="text-rose-500">*</span>
              </label>
              <select
                value={mapelId}
                onChange={(e) => setMapelId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 transition-all text-slate-800"
              >
                {kitabList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.namaKitab} ({k.kategori})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tingkat / Kelas Santri <span className="text-rose-500">*</span>
              </label>
              <select
                value={kelasId}
                onChange={(e) => setKelasId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-600 transition-all text-slate-800"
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
                Format / Jenis Materi
              </label>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                {(['pdf', 'ringkasan', 'video', 'audio'] as JenisMateri[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setJenisMateri(type)}
                    className={`py-1 text-[11px] font-semibold rounded capitalize transition-all ${
                      jenisMateri === type
                        ? 'bg-sky-800 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {type === 'ringkasan' ? 'Teks' : type.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status Publikasi
              </label>
              <select
                value={statusPublikasi}
                onChange={(e) => setStatusPublikasi(e.target.value as 'publik' | 'draft')}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none text-slate-800"
              >
                <option value="publik">Publikasikan (Dapat dibaca Santri)</option>
                <option value="draft">Simpan Sebagai Draf (Guru saja)</option>
              </select>
            </div>
          </div>

          {/* Conditional upload input depending on format */}
          {jenisMateri === 'pdf' && (
            <div className="p-4 bg-slate-50 border border-dashed border-slate-300 rounded-xl">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Berkas PDF Kitab / Dokumen Pelajaran
              </label>
              <div className="flex items-center gap-3">
                <label className="cursor-pointer px-3 py-2 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-xs font-medium text-slate-700 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-sky-700" />
                  <span>Pilih Dokumen PDF</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                <span className="text-xs text-slate-500 truncate max-w-xs">
                  {fileName ? `${fileName} (${fileSize})` : 'Belum ada berkas dipilih (bawaan simulasi)'}
                </span>
              </div>
            </div>
          )}

          {jenisMateri === 'video' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tautan Video Kajian (YouTube Embed / MP4)
              </label>
              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/embed/..."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
              />
            </div>
          )}

          {/* Arabic Text & Harakat */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Teks Matan Arab (Berharakat)
              </label>
              <span className="text-[10px] text-slate-500 font-arabic">النص العربي الأصلي</span>
            </div>
            <textarea
              rows={4}
              value={arabText}
              onChange={(e) => setArabText(e.target.value)}
              placeholder="Ketikkan atau tempel matan kitab dalam huruf Arab..."
              className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 font-arabic text-right dir-rtl leading-loose text-slate-900"
              dir="rtl"
            />
          </div>

          {/* Indonesian Translation & Pegon */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Terjemahan Bahasa Indonesia
              </label>
              <textarea
                rows={3}
                value={terjemah}
                onChange={(e) => setTerjemah(e.target.value)}
                placeholder="Arti atau terjemah ringkas..."
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Makna Pegon / Gandul (Opsional)
              </label>
              <textarea
                rows={3}
                value={maknaPegon}
                onChange={(e) => setMaknaPegon(e.target.value)}
                placeholder="Contoh: الْكَلَامُ (utawi kalam) هُوَ (iku)..."
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none font-arabic text-right dir-rtl text-slate-800"
                dir="rtl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deskripsi & Catatan Pembelajaran
            </label>
            <textarea
              rows={2}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Tuliskan petunjuk untuk santri mengenai materi ini..."
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none text-slate-800"
            />
          </div>

          {/* Modal Footer */}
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
              <span>{materiToEdit ? 'Simpan Perubahan' : 'Unggah Materi'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
