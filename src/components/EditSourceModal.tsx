import React, { useState, useEffect } from 'react';
import { SourceItem, SourceType } from '../types';
import { AlignLeft, FileText, Link, X, Save, Sparkles, Upload, Loader2, AlertTriangle } from 'lucide-react';
import { extractTextFromFile } from '../utils/fileExtractor';

interface EditSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  source: SourceItem | null;
  onSaveSource: (updatedSource: SourceItem) => void;
}

export const EditSourceModal: React.FC<EditSourceModalProps> = ({
  isOpen,
  onClose,
  source,
  onSaveSource,
}) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<SourceType>('TEXT');
  const [content, setContent] = useState('');
  const [url, setUrl] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);

  useEffect(() => {
    if (source) {
      setTitle(source.title || '');
      setType(source.type || 'TEXT');
      setContent(source.content || '');
      setUrl(source.url || '');
    }
  }, [source]);

  if (!isOpen || !source) return null;

  const isRawPdf = content.startsWith('%PDF-') || content.includes('/FlateDecode');

  const handleFileReupload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExtracting(true);
    try {
      const text = await extractTextFromFile(file);
      setContent(text);
    } catch (err) {
      console.error('Kunde inte extrahera text:', err);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const updated: SourceItem = {
      ...source,
      title: title.trim(),
      type,
      content: content.trim(),
      url: type === 'URL' ? url.trim() : source.url,
    };

    onSaveSource(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl relative space-y-5 text-slate-100">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-xl bg-slate-800/80 border border-slate-700 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-xl">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Redigera Regel / Grundkälla</h3>
            <p className="text-xs text-slate-400">
              Anpassa textinnehållet och instruktionerna i Mentorns Kärna.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Type Selector */}
          <div className="space-y-1.5">
            <label className="block text-slate-300 font-semibold">Typ av Källa</label>
            <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setType('TEXT')}
                className={`py-2 rounded-lg font-bold flex items-center justify-center space-x-1.5 transition ${
                  type === 'TEXT' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <AlignLeft className="w-3.5 h-3.5" />
                <span>Text / Regel</span>
              </button>
              <button
                type="button"
                onClick={() => setType('FILE')}
                className={`py-2 rounded-lg font-bold flex items-center justify-center space-x-1.5 transition ${
                  type === 'FILE' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Dokument</span>
              </button>
              <button
                type="button"
                onClick={() => setType('URL')}
                className={`py-2 rounded-lg font-bold flex items-center justify-center space-x-1.5 transition ${
                  type === 'URL' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Link className="w-3.5 h-3.5" />
                <span>URL / Länk</span>
              </button>
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label className="block text-slate-300 font-semibold">Rubrik / Regelnamn</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="t.ex. Min ICT Model 2026 Regelbok"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white font-semibold focus:border-cyan-500 focus:outline-none"
              required
            />
          </div>

          {/* URL if URL type */}
          {type === 'URL' && (
            <div className="space-y-1.5">
              <label className="block text-slate-300 font-semibold">URL Länk</label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-cyan-300 font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>
          )}

          {/* Text Content */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-slate-300 font-semibold">
                Textinnehåll & Regelinstruktioner
              </label>

              <label className="cursor-pointer px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-bold rounded-lg border border-slate-700 transition flex items-center space-x-1">
                {isExtracting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Extraherar...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Ladda upp PDF / Fil på nytt</span>
                  </>
                )}
                <input
                  type="file"
                  accept=".pdf,.txt,.md,.json,.csv"
                  onChange={handleFileReupload}
                  className="hidden"
                  disabled={isExtracting}
                />
              </label>
            </div>

            {isRawPdf && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start space-x-2 text-amber-300 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Uppmärksamma: Rå PDF-binärkod upptäckt!</p>
                  <p className="text-[11px] text-amber-200/80 mt-0.5">
                    Detta innehåll innehåller rå PDF-kod (stream / %PDF-1.7) istället för ren text. AI-modellen kan inte tolka komprimerade PDF-strömmar. Klicka på knappen ovan för att ladda upp PDF-filen igen så extraheras den rena texten automatiskt!
                  </p>
                </div>
              </div>
            )}

            <textarea
              rows={8}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Skriv eller klistra in dina handelsregler, Kill Zone instruktioner, HTF bias villkor..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 leading-relaxed font-sans focus:border-cyan-500 focus:outline-none resize-y"
              required
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl transition"
            >
              Avbryt
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-gradient-to-r from-cyan-600 to-emerald-500 hover:from-cyan-500 hover:to-emerald-400 text-slate-950 font-black rounded-xl transition shadow-lg shadow-cyan-500/20 flex items-center space-x-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Spara Ändringar</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
