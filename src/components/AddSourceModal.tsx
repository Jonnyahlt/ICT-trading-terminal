import React, { useState } from 'react';
import { SourceItem, SourceType } from '../types';
import { FileText, Link, AlignLeft, Upload, X, CheckCircle2, Sparkles, Loader2 } from 'lucide-react';
import { extractTextFromFile } from '../utils/fileExtractor';

interface AddSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddSource: (source: SourceItem) => void;
}

export const AddSourceModal: React.FC<AddSourceModalProps> = ({
  isOpen,
  onClose,
  onAddSource,
}) => {
  const [activeTab, setActiveTab] = useState<SourceType>('TEXT');
  const [title, setTitle] = useState('');
  const [textContent, setTextContent] = useState('');
  const [url, setUrl] = useState('');
  const [urlDescription, setUrlDescription] = useState('');

  // File upload state
  const [file, setFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState('');
  const [isExtractingFile, setIsExtractingFile] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    if (!title) {
      setTitle(selectedFile.name);
    }

    setIsExtractingFile(true);
    try {
      const extractedText = await extractTextFromFile(selectedFile);
      setFileContent(extractedText);
    } catch (err) {
      console.error('Filinläsningsfel:', err);
      setFileContent(`[Fel vid läsning av fil: ${selectedFile.name}]`);
    } finally {
      setIsExtractingFile(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let newSource: SourceItem;

    if (activeTab === 'FILE') {
      if (!file && !fileContent) return;
      newSource = {
        id: `src_${Date.now()}`,
        title: title || file?.name || 'Uppladdad Fil',
        type: 'FILE',
        content: fileContent || `Fil: ${file?.name}`,
        fileName: file?.name,
        fileSize: file ? `${(file.size / 1024).toFixed(1)} KB` : 'N/A',
        createdAt: new Date().toISOString().slice(0, 10),
        isActive: true,
      };
    } else if (activeTab === 'TEXT') {
      if (!title || !textContent) return;
      newSource = {
        id: `src_${Date.now()}`,
        title,
        type: 'TEXT',
        content: textContent,
        createdAt: new Date().toISOString().slice(0, 10),
        isActive: true,
      };
    } else {
      // URL
      if (!title || !url) return;
      newSource = {
        id: `src_${Date.now()}`,
        title,
        type: 'URL',
        content: urlDescription || `Länk: ${url}`,
        url,
        createdAt: new Date().toISOString().slice(0, 10),
        isActive: true,
      };
    }

    onAddSource(newSource);
    // Reset form
    setTitle('');
    setTextContent('');
    setUrl('');
    setUrlDescription('');
    setFile(null);
    setFileContent('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative space-y-5">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 text-slate-400 hover:text-white rounded-lg transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
          <div className="p-2.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded-xl">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Addera Källa till AI Partnern</h3>
            <p className="text-xs text-slate-400">
              Mata in filer, anteckningar eller länkar så att din ICT Mentor utgår ifrån dina personliga regler.
            </p>
          </div>
        </div>

        {/* Source Type Selector Tabs */}
        <div className="grid grid-cols-3 gap-2 bg-slate-800/60 p-1 rounded-xl border border-slate-700/60 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('TEXT')}
            className={`py-2 rounded-lg font-bold flex items-center justify-center space-x-1.5 transition ${
              activeTab === 'TEXT'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlignLeft className="w-4 h-4" />
            <span>Text / Regler</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('FILE')}
            className={`py-2 rounded-lg font-bold flex items-center justify-center space-x-1.5 transition ${
              activeTab === 'FILE'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Fil / Dokument</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('URL')}
            className={`py-2 rounded-lg font-bold flex items-center justify-center space-x-1.5 transition ${
              activeTab === 'URL'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Link className="w-4 h-4" />
            <span>URL / Länk</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* TAB 1: TEXT / ANTECKNING */}
          {activeTab === 'TEXT' && (
            <>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Titel / Namn på Källan</label>
                <input
                  type="text"
                  placeholder="t.ex. Min Tradingplan & ICT Regler"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Textinnehåll / Instruktioner</label>
                <textarea
                  rows={6}
                  placeholder="Klistra in dina regler, strategier, checklista eller kommentarer här..."
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none resize-none leading-relaxed"
                  required
                />
              </div>
            </>
          )}

          {/* TAB 2: FILE UPLOAD */}
          {activeTab === 'FILE' && (
            <>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Källans Namn</label>
                <input
                  type="text"
                  placeholder="t.ex. ICT Silver Bullet PDF Guide"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Ladda upp Fil (.txt, .md, .json, .csv, .pdf)</label>
                <div className="border-2 border-dashed border-slate-700 hover:border-cyan-500 rounded-xl p-6 text-center bg-slate-800/40 transition flex flex-col items-center justify-center cursor-pointer">
                  <input
                    type="file"
                    onChange={handleFileChange}
                    accept=".txt,.md,.json,.csv,.pdf,.png,.jpg"
                    className="hidden"
                    id="source-file-input"
                    disabled={isExtractingFile}
                  />
                  <label htmlFor="source-file-input" className="cursor-pointer flex flex-col items-center space-y-2">
                    {isExtractingFile ? (
                      <>
                        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
                        <span className="text-cyan-300 font-semibold animate-pulse">
                          Extraherar ren text från PDF / Dokument...
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-cyan-400" />
                        <span className="text-slate-300 font-medium">
                          {file ? file.name : 'Klicka här för att välja fil eller dra hit den'}
                        </span>
                        <span className="text-[10px] text-slate-500">Stödjer textfiler, anteckningar, PDF och dokument</span>
                      </>
                    )}
                  </label>
                </div>
              </div>

              {fileContent && !isExtractingFile && (
                <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700 font-mono text-[11px] text-slate-300">
                  {fileContent.includes('data:image/') ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={fileContent.slice(fileContent.indexOf('data:image/'))}
                        alt="Förhandsgranskning källa"
                        className="w-16 h-16 object-cover rounded-lg border border-cyan-500/50 shadow"
                      />
                      <div>
                        <span className="text-cyan-300 font-bold block text-xs">📷 Bild-källa laddades upp!</span>
                        <span className="text-slate-400 text-[10px] block">
                          Bilden bifogas automatiskt som visuell analyskälla till din AI Mentor.
                        </span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="text-[10px] text-cyan-400 font-bold mb-1 flex items-center justify-between">
                        <span>✓ Extraherad ren text ({fileContent.length} tecken):</span>
                      </div>
                      <p className="whitespace-pre-line text-slate-300 leading-relaxed max-h-28 overflow-y-auto">{fileContent.slice(0, 400)}...</p>
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {/* TAB 3: URL / LINK */}
          {activeTab === 'URL' && (
            <>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Rubrik för Länken</label>
                <input
                  type="text"
                  placeholder="t.ex. Min TradingView Chart NQ1!"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">URL / Länk</label>
                <input
                  type="url"
                  placeholder="https://www.tradingview.com/x/..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Beskrivning / Vad länken innehåller</label>
                <textarea
                  rows={3}
                  placeholder="Kort beskrivning av vad AI-partnern ska veta om denna länk..."
                  value={urlDescription}
                  onChange={(e) => setUrlDescription(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-xl p-2.5 focus:border-cyan-500 focus:outline-none resize-none"
                />
              </div>
            </>
          )}

          <div className="flex justify-end space-x-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 text-slate-300 font-bold rounded-xl hover:bg-slate-700 transition"
            >
              Avbryt
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-cyan-600/20 transition flex items-center space-x-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Spara Källa</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
