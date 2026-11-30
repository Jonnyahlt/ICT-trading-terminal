import * as pdfjsLib from 'pdfjs-dist';

// Configure pdfjs worker source using CDN matching pdfjsLib version
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export async function extractTextFromFile(file: File): Promise<string> {
  const fileType = file.type;
  const fileName = file.name.toLowerCase();

  // If PDF
  if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageItems = textContent.items
          .map((item: any) => item.str)
          .join(' ');
        
        if (pageItems.trim()) {
          fullText += `[Sida ${i}]\n${pageItems}\n\n`;
        }
      }

      if (!fullText.trim()) {
        return `[Fil: ${file.name} - Inget textinnehåll kunde extraheras. Filen kan bestå av scannade bilder utan OCR.]`;
      }

      return fullText.trim();
    } catch (err) {
      console.error('Kunde inte läsa PDF-text med pdf.js:', err);
      // Fallback message so raw binary stream is not inserted
      return `[PDF-extrahering misslyckades för ${file.name}. Vänligen kopiera och klistra in texten direkt via fliken "Text / Regel".]`;
    }
  }

  // If Image file
  if (fileType.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(fileName)) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        resolve(`[BILD-KÄLLA: ${file.name}]\n${dataUrl}`);
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  }

  // Standard plain text, markdown, json, csv, log
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string || '';
      if (text.startsWith('%PDF-')) {
        resolve(`[PDF-binärkod upptäckt. Använd PDF-extraheraren eller klistra in texten manuellt.]`);
      } else if (text.includes('\0') || /[\x00-\x08\x0E-\x1F]/.test(text.slice(0, 500)) || text.startsWith('PNG') || text.includes('IHDR')) {
        resolve(`[Uppmärksammade binärt filinnehåll i ${file.name}. Ladda upp bilden/filen som ett godkänt format.]`);
      } else {
        resolve(text);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsText(file);
  });
}
