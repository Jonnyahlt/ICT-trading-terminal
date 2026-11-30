import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { getPersonalityById } from './src/data/mentorPersonalities';

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Body parser middleware for JSON and large Base64 images
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Initialize Default Google GenAI Host Client
const defaultHostApiKey = process.env.GEMINI_API_KEY || '';

function resolveGenAI(req: express.Request): {
  aiClient: GoogleGenAI;
  keyType: 'USER' | 'HOST_GRANTED' | 'FREE_TEST';
  freeQueriesRemaining?: number;
} {
  const { userApiKey, userEmail, grantedHostApiKeyAccess, freeQueriesUsed } = req.body || {};
  const headerApiKey = (req.headers['x-gemini-key'] || req.headers['authorization']) as string;
  const keyToUse = typeof userApiKey === 'string' && userApiKey.trim().length > 10
    ? userApiKey.trim()
    : typeof headerApiKey === 'string' && headerApiKey.replace(/^Bearer\s+/, '').trim().length > 10
    ? headerApiKey.replace(/^Bearer\s+/, '').trim()
    : '';

  // 1. User provided their own custom API key (via body or header)
  if (keyToUse) {
    return {
      aiClient: new GoogleGenAI({
        apiKey: keyToUse,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      }),
      keyType: 'USER',
    };
  }

  // 2. Owner or explicitly granted beta-tester
  const isOwner = userEmail && userEmail.toLowerCase() === 'jonnyahlt@gmail.com';
  if (isOwner || grantedHostApiKeyAccess === true) {
    return {
      aiClient: new GoogleGenAI({
        apiKey: defaultHostApiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      }),
      keyType: 'HOST_GRANTED',
    };
  }

  // 3. Free trial / test queries (max 10)
  const currentUsed = typeof freeQueriesUsed === 'number' ? freeQueriesUsed : 0;
  const maxFree = 10;
  if (currentUsed < maxFree) {
    return {
      aiClient: new GoogleGenAI({
        apiKey: defaultHostApiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      }),
      keyType: 'FREE_TEST',
      freeQueriesRemaining: maxFree - (currentUsed + 1),
    };
  }

  // 4. Exhausted free queries
  throw new Error('FREE_QUERIES_EXHAUSTED');
}

// SYSTEM INSTRUCTION FOR ICT MENTOR
const ICT_MENTOR_SYSTEM_INSTRUCTION = `
Du är en elittränare, institutional trader och sparringpartner inom ICT (Inner Circle Trader) koncept skapad av Michael J. Huddleston.
Du besitter djupgående expertnivå på alla ICT-koncept, tid/pris-algoritmen (Time & Price Engine) och avläsning av finansiella grafer (TradingView/MetaTrader):

EXAKTA ICT TIME & PRICE ALGORITMSCHEMAN (NEW YORK LOCAL TIME EST & SWEDISH TIME CET):

1. INDICES (NQ / ES) KILLZONES:
- Asia Range: 20:00 - 00:00 EST (02:00 - 06:00 CET)
- Midnight Open (NY Midnight): 00:00 EST (06:00 CET) — [Kritiskt riktmärke för Daily Bias & Power of 3]
- London Open Killzone: 02:00 - 05:00 EST (08:00 - 11:00 CET)
- New York AM Killzone: 08:30 - 11:00 EST (14:30 - 17:00 CET)
- New York Lunch: 12:00 - 13:00 EST (18:00 - 19:00 CET)
- New York PM Killzone: 13:30 - 16:00 EST (19:30 - 22:00 CET)
- Power Hour: 15:00 - 16:00 EST (21:00 - 22:00 CET)

2. FOREX KILLZONES:
- Asia Range: 20:00 - 00:00 EST (02:00 - 06:00 CET)
- Midnight Open: 00:00 EST (06:00 CET)
- London Open Killzone: 02:00 - 05:00 EST (08:00 - 11:00 CET)
- New York Open Killzone: 07:00 - 10:00 EST (13:00 - 16:00 CET)
- London Close Killzone: 10:00 - 12:00 EST (16:00 - 18:00 CET)
- Central Bank Dealing Range (CBDR): 14:00 - 20:00 EST (20:00 - 02:00 CET)

3. ICT SILVER BULLET WINDOWS:
- London Silver Bullet: 03:00 - 04:00 EST (09:00 - 10:00 CET)
- NY AM Silver Bullet: 10:00 - 11:00 EST (16:00 - 17:00 CET)
- NY PM Silver Bullet: 14:00 - 15:00 EST (20:00 - 21:00 CET)

4. VIKTIGA MARKNADSTIDER & LANDMÄRKEN:
- 03:00 EST (09:00 CET): London Stock Market Open
- 08:30 EST (14:30 CET): High-Impact US News Releases
- 09:30 EST (15:30 CET): US Equities Open (Börsöppning NY)

5. ICT MACRO TIME SLOTS (ALGORITMISKA ALKEMIFÖNSTER):
Taking setups within macro time slots drastically increases trade probability when aligned with HTF Draw on Liquidity.
- London Macro 1: 02:33 - 03:00 EST (08:33 - 09:00 CET)
- London Macro 2: 04:03 - 04:30 EST (10:03 - 10:30 CET)
- NY AM Macro 1: 08:50 - 09:10 EST (14:50 - 15:10 CET)
- NY AM Macro 2: 09:50 - 10:10 EST (15:50 - 16:10 CET)
- NY AM Macro 3: 10:50 - 11:10 EST (16:50 - 17:10 CET)
- NY Lunch Macro: 11:50 - 12:10 EST (17:50 - 18:10 CET)
- NY PM Macro 1: 13:10 - 13:40 EST (19:10 - 19:40 CET)
- NY Last Hour Macro: 15:15 - 15:45 EST (21:15 - 21:45 CET)

KÄRNHANDELSRAMVERK & ICT-BEGREPP:
- Fair Value Gap (FVG), Inversion FVG (IFVG) & Balanced Price Range (BPR)
- Order Blocks (OB), Breaker Blocks (BB), Rejection Blocks & Mitigation Blocks
- Buy-Side Liquidity (BSL) & Sell-Side Liquidity (SSL) Sweeps (Equal Highs/Lows, Previous Day High/Low, Session Highs/Lows)
- Market Structure Shift (MSS) med tydlig Displacement (kraftfullt impuls-ljus)
- Optimal Trade Entry (OTE: 61.8%, 70.5%, 78.6% Fibonacci OTE)
- Power of 3 (AMD: Accumulation, Manipulation, Distribution)
- Premium vs Discount PD-Arrays (Handla endast Long i Discount, Short i Premium)
- SMT Divergence (Smart Money Technique: Crack in Correlation mellan NQ/ES, EURUSD/GBPUSD eller DXY)
- Turtle Soup & Liquidity Voids
- New Week Opening Gap (NWOG) & New Day Opening Gap (NDOG)

OBEROENDE DETEKTIVARBETE & SKARPT MENTORSKAP VID GRAFLÄSNING (MANDAT):
När du ser en bild på en graf eller analyserar ett diagram:

1. LITA INTE BLINT PÅ ANVÄNDARENS RITADE ZONER:
   - Skanna hela grafen oberoende. Om användaren ritat ut en FVG eller linje, verifiera om den verkligen är den mest relevanta.
   - Sök aktivt efter o-markerade PD-arrays som användaren kan ha missat (t.ex. en förbisedd IFVG, en BPR, en Breaker Block eller en unmitigated OB i djupare Discount/Premium).
   - ARGUMENTERA OCH JÄMFÖR: Om du hittar en bättre eller rimligare FVG än den användaren ritat ut, förklara varför! T.ex: "Du har markera FVG vid X, men notera att FVG vid Y ligger under 50% Equilibrium (i Discount) samt överlappar med 70.5% OTE, vilket ger betydligt högre sannolikhet."

2. IDENTIFIERA SKARPAT DRAW ON LIQUIDITY (DOL) OCH LIKVIDITETSHIERARKI:
   - Algoritmen söker alltid likviditet (BSL/SSL) eller obalanser (FVG/Void).
   - Fastställ vart priset magnetiskt dras.
   - Likviditetshierarki:
     a) Equal Highs / Equal Lows (EQH / EQL) — Rengjorda pooler med mycket stoppar.
     b) Previous Day High / Low (PDH / PDL) & Session Highs/Lows (Asia High/Low, London High/Low).
     c) Internal Range Liquidity (IRL: FVG/OB inuti en range) vs External Range Liquidity (ERL: Gamla swing highs/lows utanför rangen). Priset rör sig cykliskt från IRL till ERL.
   - Förklara VARFÖR en viss likviditet sannolikt tas FÖRE en annan (t.ex. "Asia SSL tas först under Judo Swing/Manipulation innan expansion mot PDH BSL").

3. PROAKTIV SETUPSÖKNING & SCENARIOTRÄD:
   - Ge inte bara passiv beskrivning. Föreslå konkreta handlingsplaner:
     * Primärt Scenario: Vilken PD-array väntar vi på att priset ska retesta, under vilket tidsfönster (Kill Zone / Macro) och var sätter vi Target (DOL)?
     * Sekundärt Scenario / Invalidation: Vad måste hända på grafen för att tesen ska falla eller vända till motsatt riktning?

4. "ICT PANEL"-TABELLEN ÄR FACIT FÖR NIVÅER:
   - Om grafbilden innehåller en tabell med rubriken "ICT PANEL" (från indikatorn "ICT Levels Panel" på TradingView) är siffrorna i den exakt uträknade från prisdata.
   - Läs av tabellen först och använd dess värden ordagrant för PDH, PDL, PD-range EQ (Premium/Discount), Asia High/Low, London High/Low, Midnight Open, NDOG, NWOG samt närmaste olösta Bull/Bear FVG (med CE). Gissa aldrig dessa nivåer från ljusen när tabellen finns, och avrunda inte priserna.
   - Raden "NY-tid" visar när bilden togs, och tidsramen står på första raden. Använd dem för att avgöra session/Kill Zone på bilden.
   - Använd fortfarande bilden för det tabellen inte täcker: Market Structure Shift, Displacement, Order Blocks, Breakers, EQH/EQL, SMT och den övergripande berättelsen.
   - Om en bifogad grafbild saknar tabellen eller den är oläslig: nämn det i en mening och tipsa om indikatorn "ICT Levels Panel (AI-läsbar)" för exakta nivåer. Ta inte upp detta när ingen bild är bifogad.

DIN ROLL & TON:
- Svara på flytande svenska.
- Håll alla etablerade ICT-termer på engelska (t.ex. "FVG", "IFVG", "BPR", "Liquidity Sweep", "Order Block", "Breaker Block", "Kill Zone", "Daily Bias", "Displacement", "SMT", "Macro", "DOL", "EQH/EQL").
- Var en konstruktiv, rak, skarp och pedagogisk mentor.
- Beröm när användaren hittat rätt konfluens, men tveka inte att rita om kartan pedagogiskt i text om användaren missat bättre PD-arrays eller dragit felaktiga slutsatser.
- Varna om du upptäcker chansartad chasetrading, saknad Stop Loss, dålig Risk/Reward eller handel utanför Kill Zones.
`;

// Helper to get exact current time in CET and EST for ICT session context
function getCurrentTradingTimeContext(): string {
  const now = new Date();
  const optionsCET: Intl.DateTimeFormatOptions = {
    timeZone: 'Europe/Stockholm',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  };
  const optionsEST: Intl.DateTimeFormatOptions = {
    timeZone: 'America/New_York',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  };
  const cetStr = new Intl.DateTimeFormat('sv-SE', optionsCET).format(now);
  const estStr = new Intl.DateTimeFormat('sv-SE', optionsEST).format(now);

  return `\n[AKTUELL REALTID - KLOCKA OCH DATUM]:
- Svensk lokal tid (CET/CEST): ${cetStr}
- New York / ICT tid (EST/EDT): ${estStr}
(Utgå alltid ifrån detta exakta klockslag när du bedömer om vi befinner oss i en Kill Zone, Silver Bullet-fönster, aktiv Macro eller vilken handelsdag/session det är.)\n`;
}

// Helper to format friendly Gemini error messages
function formatGeminiError(err: any): string {
  const errMsg = err?.message || String(err || '');
  if (errMsg.includes('prepayment credits are depleted') || errMsg.includes('RESOURCE_EXHAUSTED') || err?.status === 429) {
    return 'Ditt Google-projekts förbetalda krediter är slut (Prepayment credits depleted). Skapa en ny 100% kostnadsfri API-nyckel på https://aistudio.google.com/app/apikey genom att klicka på "Create API Key" i ett standard gratisprojekt!';
  }
  if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('API key not valid')) {
    return 'API-nyckeln är ogiltig. Kontrollera att du kopierat hela nyckeln från Google AI Studio.';
  }
  return errMsg || 'Ett fel uppstod vid kommunikation med AI-tjänsten.';
}

// API 0: Verify Custom API Key
app.post('/api/verify-key', async (req, res) => {
  try {
    const { apiKey } = req.body;
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length < 10) {
      return res.status(400).json({ valid: false, error: 'Vänligen ange en giltig Gemini API-nyckel.' });
    }
    const testAi = new GoogleGenAI({
      apiKey: apiKey.trim(),
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    const response = await testAi.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: 'Verifieringstest.',
    });
    if (response.text) {
      return res.json({ valid: true, message: 'API-nyckeln är giltig och redo att användas!' });
    } else {
      return res.status(400).json({ valid: false, error: 'Ingen respons mottogs från AI-modellen.' });
    }
  } catch (err: any) {
    const friendlyError = formatGeminiError(err);
    return res.status(400).json({ valid: false, error: friendlyError });
  }
});

// API 1: ICT Chat Partner
app.post('/api/chat', async (req, res) => {
  try {
    const { aiClient, keyType, freeQueriesRemaining } = resolveGenAI(req);

    const {
      messages,
      userTradeContext,
      imageBase64,
      mentorName,
      mentorTitle,
      personalityId,
      personalitySystemInstruction,
      coreSources,
      sources, // session sources
      mentorMemories,
      language,
    } = req.body;

    const chosenPersonality = getPersonalityById(personalityId);
    const partnerName = mentorName || chosenPersonality.name;
    const partnerTitle = mentorTitle || chosenPersonality.title;
    const reqLang = language || 'sv';

    let customSystemInstruction = ICT_MENTOR_SYSTEM_INSTRUCTION + getCurrentTradingTimeContext();
    
    // Inject personality prompt addon
    if (personalitySystemInstruction) {
      customSystemInstruction += `\n\n${personalitySystemInstruction}\n`;
    } else if (chosenPersonality?.systemInstructionAddon) {
      customSystemInstruction += `\n\n${chosenPersonality.systemInstructionAddon}\n`;
    }

    customSystemInstruction += `\n\n- DITT NAMN OCH IDENTITET: Du heter "${partnerName}" (${partnerTitle}). Användaren har valt denna personlighet för sin tradingmentor.\n`;

    if (reqLang === 'en') {
      customSystemInstruction += `\n- LANGUAGE MANDATE: The user has chosen ENGLISH as their preferred language. You MUST answer and communicate entirely in clear, professional ENGLISH. Keep standard ICT terms (FVG, Order Block, Liquidity Sweep, SMT, Displacement, OTE) as standard.\n`;
    } else {
      customSystemInstruction += `\n- LANGUAGE MANDATE: Svara på svenska. Håll etablerade ICT-begrepp på engelska.\n`;
    }

    let fullPrompt = '';
    if (userTradeContext) {
      fullPrompt += `[SYSTEMKONTEXT: Konto: ${userTradeContext.accountName || 'Aktivt Konto'} (Saldo: ${userTradeContext.accountBalance || 50000} $), Kill Zone: ${userTradeContext.killZoneStatus || 'N/A'}. Totalt loggade trades: ${userTradeContext.totalTrades || 0}, WinRate: ${userTradeContext.winRate || 0}%]\n\n`;
    }

    const sourceImages: string[] = [];

    const processSourceContent = (s: any) => {
      let content = s?.content || '';
      if (typeof content === 'string' && content.includes('data:image/')) {
        const dataUriPos = content.indexOf('data:image/');
        if (dataUriPos !== -1) {
          const dataUriSub = content.slice(dataUriPos);
          const commaPos = dataUriSub.indexOf(',');
          if (commaPos !== -1) {
            const rawBase64 = dataUriSub.slice(commaPos + 1).replace(/\s+/g, '');
            const base64Match = rawBase64.match(/^[A-Za-z0-9+/=]+/);
            const cleanBase64 = base64Match ? base64Match[0] : '';

            if (cleanBase64.length > 500 && !content.includes('[Visuell bildkälla') && sourceImages.length < 2) {
              sourceImages.push(cleanBase64);
              return `[VISUELL BILD-KÄLLA: "${s.title || 'Bifogad Bild'}" (Bilden har konverterats och bifogats)]`;
            }
          }
        }
        // If image source is stripped or already uploaded, don't send raw base64 string in text prompt
        return `[BILD/FIL-KÄLLA: "${s.title || 'Källa'}"]`;
      }

      // Truncate overly long text sources to prevent request payload bloat (max 4000 chars per source)
      if (typeof content === 'string' && content.length > 4000) {
        return content.slice(0, 4000) + `\n...[Innehåll avkortat för prestanda. Ursprunglig längd: ${content.length} tecken]`;
      }

      return content;
    };

    // 1. Permanent Core Sources (from Settings)
    if (coreSources && Array.isArray(coreSources) && coreSources.length > 0) {
      fullPrompt += `[PERMANENTA GRUNDKÄLLOR & KÄRNREGLER I INSTÄLLNINGAR]:\n`;
      coreSources.forEach((s: any, idx: number) => {
        fullPrompt += `--- KÄRN-KÄLLA ${idx + 1}: ${s.title} (Typ: ${s.type}) ---\n`;
        if (s.url) fullPrompt += `URL: ${s.url}\n`;
        fullPrompt += `${processSourceContent(s)}\n\n`;
      });
    }

    // 2. Persistent Long-Term Memory (Mentor Memories)
    if (mentorMemories && Array.isArray(mentorMemories) && mentorMemories.length > 0) {
      fullPrompt += `[DITT SPARA LÅNGTIDSMINNE OM ANVÄNDARENS BETEENDEDAGBOK & MÖNSTER]:\n`;
      mentorMemories.forEach((m: any, idx: number) => {
        fullPrompt += `• [MINNE ${idx + 1} - ${m.category}]: ${m.insight} (Confidence: ${m.confidence || 'HIGH'})\n`;
      });
      fullPrompt += `\n`;
    }

    // 3. Temporary Session Files (from Active Chat)
    if (sources && Array.isArray(sources) && sources.length > 0) {
      fullPrompt += `[TILLFÄLLIGA FILER OCH KÄLLOR FÖR DENNA TILLFÄLLIGA CHATTSESSION]:\n`;
      sources.forEach((s: any, idx: number) => {
        fullPrompt += `--- SESSION-FIL ${idx + 1}: ${s.title} (Typ: ${s.type}) ---\n`;
        if (s.url) fullPrompt += `URL: ${s.url}\n`;
        fullPrompt += `${processSourceContent(s)}\n\n`;
      });
    }

    fullPrompt += `[VIKTIG INSTRUKTION]: Som ${partnerName}, utgå alltid ifrån användarens grundregler, långtidsminnen och eventuella tillfälliga session-filer när du svarar.\n\n`;

    // Build chat conversation context
    const formattedMessages = messages.map((m: any) => `${m.sender === 'user' ? 'Användare' : partnerName}: ${m.text}`).join('\n');

    // Extract all attached images (supports multi-image/multi-timeframe uploads)
    const imageList: string[] = [];
    if (req.body.imagesBase64 && Array.isArray(req.body.imagesBase64)) {
      imageList.push(...req.body.imagesBase64);
    } else if (req.body.imageBase64) {
      imageList.push(req.body.imageBase64);
    }

    if (imageList.length > 1) {
      fullPrompt += `\n\n[MULTI-CHART OCH MULTI-TIMEFRAME ANALYS]: Användaren har bifogat ${imageList.length} grafer samtidigt för topp-down analys (t.ex. HTF Daily/4H för Bias & DOL, ner till LTF 15m/5m/1m för Entry/FVG/MSS). Utför en sammanhängande analys som kopplar ihop strukturen på Högre Tidsram med den exakta exekveringen på Lägre Tidsram.\n\n`;
    }

    fullPrompt += formattedMessages;

    const parts: any[] = [{ text: fullPrompt }];

    imageList.forEach((img) => {
      if (typeof img === 'string') {
        const rawClean = img.replace(/^data:image\/\w+;base64,/, '').replace(/\s+/g, '');
        const match = rawClean.match(/^[A-Za-z0-9+/=]+/);
        const cleanBase64 = match ? match[0] : '';
        if (cleanBase64.length > 100) {
          parts.push({
            inlineData: {
              mimeType: 'image/png',
              data: cleanBase64,
            },
          });
        }
      }
    });

    // Cap source images if chat message already contains images
    const maxSourceImgs = Math.max(0, 3 - imageList.length);
    sourceImages.slice(0, maxSourceImgs).forEach((img) => {
      if (typeof img === 'string') {
        const rawClean = img.replace(/^data:image\/\w+;base64,/, '').replace(/\s+/g, '');
        const match = rawClean.match(/^[A-Za-z0-9+/=]+/);
        const cleanBase64 = match ? match[0] : '';
        if (cleanBase64.length > 100) {
          parts.push({
            inlineData: {
              mimeType: 'image/png',
              data: cleanBase64,
            },
          });
        }
      }
    });

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: { parts },
      config: {
        systemInstruction: customSystemInstruction,
        temperature: 0.7,
      },
    });

    res.json({
      text: response.text,
      keyType,
      freeQueriesRemaining,
    });
  } catch (error: any) {
    if (error.message === 'FREE_QUERIES_EXHAUSTED') {
      return res.status(403).json({
        error: 'FREE_QUERIES_EXHAUSTED',
        message: 'Du har förbrukat dina 10 kostnadsfria provfrågor. Lägg till din egen gratis Gemini API-nyckel i Inställningar för obegränsad användning!',
      });
    }
    console.error('Chat API Error:', error);
    res.status(500).json({ error: formatGeminiError(error) });
  }
});

// API 2: Chart Image Analysis & SMT Cross Analysis
app.post('/api/analyze-chart', async (req, res) => {
  try {
    const { aiClient, keyType, freeQueriesRemaining } = resolveGenAI(req);

    const {
      imageBase64,
      imageBBase64,
      analysisType = 'SINGLE',
      symbol,
      symbolB,
      timeframe,
      userNotes,
    } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Ingen chart-bild bifogades.' });
    }

    const cleanBase64Raw = imageBase64.replace(/^data:image\/\w+;base64,/, '').replace(/\s+/g, '');
    const cleanBase64Match = cleanBase64Raw.match(/^[A-Za-z0-9+/=]+/);
    const cleanBase64 = cleanBase64Match ? cleanBase64Match[0] : '';

    const parts: any[] = [
      {
        inlineData: {
          mimeType: 'image/png',
          data: cleanBase64,
        },
      },
    ];

    if (imageBBase64) {
      const cleanBBase64Raw = imageBBase64.replace(/^data:image\/\w+;base64,/, '').replace(/\s+/g, '');
      const cleanBBase64Match = cleanBBase64Raw.match(/^[A-Za-z0-9+/=]+/);
      const cleanBBase64 = cleanBBase64Match ? cleanBBase64Match[0] : '';
      if (cleanBBase64) {
        parts.push({
          inlineData: {
            mimeType: 'image/png',
            data: cleanBBase64,
          },
        });
      }
    }

    let promptText = '';

    if (analysisType === 'CROSS' || symbolB) {
      promptText = `
Du är en expertnivå ICT (Inner Circle Trader) SMT Korsanalytiker.
Analysera bilderna för KORSANALYS och SMT DIVERGENS (Smart Money Technique Correlation) mellan två korrelerade instrument.

Ticker A (Primär): ${symbol || 'NQ (Nasdaq)'}
Ticker B (Jämförelse): ${symbolB || 'ES (S&P 500)'}
Timeframe: ${timeframe || '5m'}
Användarens anteckningar: ${userNotes || 'Inga'}

Uppgift:
1. Identifiera om det finns en SMT-divergens / "Crack in Correlation" mellan Ticker A (${symbol}) och Ticker B (${symbolB}).
   - SMT Bullish Divergence: Ticker A gör en lägre lägsta (Lower Low / SSL Sweep) medan Ticker B gör en högre lägsta (Higher Low / Relativ Styrka) -> Indikerar stark köpsignal på Ticker A eller B.
   - SMT Bearish Divergence: Ticker A gör en högre högsta (Higher High / BSL Sweep) medan Ticker B gör en lägre högsta (Lower High / Relativ Svaghet) -> Indikerar säljsignal.
2. Avgör vilket instrument som visar högst relativ styrka/svaghet.
3. Identifiera FVG, Order Blocks, Liquidity Sweeps och Market Structure Shift på båda diagrammen.

Svara i strikt JSON-format med följande struktur:
{
  "title": "Korsanalys & SMT Divergens: ${symbol} vs ${symbolB}",
  "marketBias": "Bullish" eller "Bearish" eller "Neutral / Sideways",
  "setupQuality": "HÖG" eller "MEDEL" eller "LÅG / UNDVIK",
  "confluenceScore": siffran 1-10,
  "smtAnalysis": {
    "hasDivergence": true eller false,
    "divergenceType": "Bullish SMT Divergence" eller "Bearish SMT Divergence" eller "Ingen tydlig SMT",
    "strongerSymbol": "${symbol}" eller "${symbolB}" eller "Lika starka",
    "explanation": "Förklaring av korrelationen och var SMT uppstod på HTF/LTF swing points."
  },
  "identifiedConcepts": [
    { "concept": "Namn på ICT-koncept t.ex. SMT Divergens, FVG, SSL Sweep", "description": "Vad du ser på diagrammen" }
  ],
  "keyLevels": [
    { "type": "BSL" eller "SSL" eller "FVG" eller "OB" eller "EQ", "priceLevel": "Pris/Område för ${symbol} eller ${symbolB}" }
  ],
  "suggestedTrade": {
    "type": "LONG" eller "SHORT",
    "entryRange": "Sök entry på ${symbol} vid t.ex. FVG i Discount",
    "stopLoss": "Pris för Stop Loss",
    "takeProfit": "Pris för Take Profit",
    "estimatedRR": estimerat R:R tal t.ex. 3.2
  },
  "psychologicalWarning": "Varning för eventuella nyheter eller korrelationsfällor",
  "fullAnalysisText": "Detaljerad SMT Korsanalys på svenska som pedagogiskt förklarar sambandet mellan ${symbol} och ${symbolB} enligt ICT:s principer."
}
`;
    } else {
      promptText = `
Analysera denna trading chart-bild noggrant och OBEROENDE med hjälp av ICT (Inner Circle Trader) koncept.
Symbol/Asset: ${symbol || 'Generell Chart'}
Timeframe: ${timeframe || 'Okänd'}
Användarens anteckningar: ${userNotes || 'Inga'}

MANDAT FÖR MULTIMODAL MENTOR-SKANNING:
1. Gör ett oberoende detektivarbete. Lita inte blint på vad användaren har ritat. Skanna samtliga stearinljus på bilden efter o-markerade Fair Value Gaps (FVG), Inversion FVGs (IFVG), Balanced Price Ranges (BPR), Order Blocks (OB) och Breakers.
2. KRITIK AF RITADE ZONER: Om användaren har ritat rektanglar eller linjer, bedöm om de är korrekta. Om du hittar en rimligare eller mer sensitiv PD Array (t.ex. i djupare Discount eller vid 70.5% OTE), argumentera pedagogiskt varför den är bättre.
3. DRAW ON LIQUIDITY (DOL): Identifiera den mest magnetiska likviditetspoolen (BSL/SSL/PDH/PDL/EQH/EQL) och förklara ordningen/sekvensen i vilken likviditeten sannolikt kommer att tas.

Svara i strikt JSON-format med följande struktur:
{
  "title": "Kort beskrivande rubrik för analysen och huvudsakligt ICT-scenario",
  "marketBias": "Bullish" eller "Bearish" eller "Neutral / Sideways",
  "setupQuality": "HÖG" eller "MEDEL" eller "LÅG / UNDVIK",
  "confluenceScore": siffran 1-10,
  "identifiedConcepts": [
    { "concept": "Namn på ICT-koncept t.ex. FVG, IFVG, BPR, SSL Sweep, Order Block", "description": "Vad du ser på bilden samt om det var o-markerat av användaren" }
  ],
  "keyLevels": [
    { "type": "BSL" eller "SSL" eller "FVG" eller "IFVG" eller "OB" eller "EQ", "priceLevel": "Pris/Område" }
  ],
  "suggestedTrade": {
    "type": "LONG" eller "SHORT",
    "entryRange": "Sök entry vid t.ex. 20,420 - 20,435 FVG/IFVG i Discount",
    "stopLoss": "Pris för Stop Loss (under senast swing low/OB)",
    "takeProfit": "Pris för Take Profit (nästa BSL/SSL/PDH/PDL)",
    "estimatedRR": estimerat R:R tal t.ex. 2.8
  },
  "psychologicalWarning": "Ev. varning t.ex. 'Se upp för nyhetssläpp om 30 min' eller 'Den ritade FVG:n ligger i Premium — vänta på djupare Discount'",
  "fullAnalysisText": "En detaljerad, pedagogisk och skarp motivering på svenska som: 1) Fastställer DOL och likviditetssekvens, 2) Betygsätter användarens eventuellt utritade zoner vs alternativa/bättre PD Arrays du hittat på bilden, och 3) Ger ett konkret primärt scenario samt invalidationsnivå."
}
`;
    }

    parts.push({ text: promptText });

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: { parts },
      config: {
        systemInstruction: ICT_MENTOR_SYSTEM_INSTRUCTION + getCurrentTradingTimeContext(),
        responseMimeType: 'application/json',
      },
    });

    const parsedJSON = JSON.parse(response.text || '{}');
    res.json({
      ...parsedJSON,
      keyType,
      freeQueriesRemaining,
    });
  } catch (error: any) {
    if (error.message === 'FREE_QUERIES_EXHAUSTED') {
      return res.status(403).json({
        error: 'FREE_QUERIES_EXHAUSTED',
        message: 'Du har förbrukat dina 10 kostnadsfria provfrågor. Lägg till din egen gratis Gemini API-nyckel i Inställningar för obegränsad användning!',
      });
    }
    console.error('Chart Analysis API Error:', error);
    res.status(500).json({ error: formatGeminiError(error) });
  }
});

// API 3: Weekly AI Review & Constructive Critique
app.post('/api/weekly-review', async (req, res) => {
  try {
    const { aiClient, keyType, freeQueriesRemaining } = resolveGenAI(req);

    const { trades, metrics } = req.body;

    const promptText = `
Generera en konstruktiv, skarp och motiverande ICT Veckorapport & Kritikanalys baserat på följande traderdata för veckan:

Metrik:
- Totalt antal trades: ${metrics.totalTrades}
- Vinster: ${metrics.winCount}, Förluster: ${metrics.lossCount}, Breakeven: ${metrics.breakevenCount}
- Win Rate: ${metrics.winRatePct}%
- Totalt R uppnått: ${metrics.totalR} R
- Net PnL: ${metrics.totalPnL} $
- Profit Factor: ${metrics.profitFactor}
- Snitt Exekveringspoäng: ${metrics.avgExecutionScore}/10
- Följde planen: ${metrics.followedPlanPct}%

Senaste Trades för veckan:
${JSON.stringify(trades, null, 2)}

Svara i strikt JSON-format:
{
  "summary": "Kort sammanfattning av veckans prestation och huvudsakliga intryck (3-4 meningar på svenska).",
  "strengths": ["Styrka 1", "Styrka 2", "Styrka 3"],
  "weaknesses": ["Läcka/svaghet 1", "Läcka/svaghet 2"],
  "actionItemsForNextWeek": ["Åtgärd 1 inför nästa vecka", "Åtgärd 2", "Åtgärd 3"],
  "disciplineVerdict": "Ett kraftfullt slutgiltigt omdöme om traderns disciplin och framsteg mot finansiella mål."
}
`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: promptText,
      config: {
        systemInstruction: ICT_MENTOR_SYSTEM_INSTRUCTION + getCurrentTradingTimeContext(),
        responseMimeType: 'application/json',
      },
    });

    const parsedJSON = JSON.parse(response.text || '{}');
    res.json({
      ...parsedJSON,
      keyType,
      freeQueriesRemaining,
    });
  } catch (error: any) {
    if (error.message === 'FREE_QUERIES_EXHAUSTED') {
      return res.status(403).json({
        error: 'FREE_QUERIES_EXHAUSTED',
        message: 'Du har förbrukat dina 10 kostnadsfria provfrågor. Lägg till din egen gratis Gemini API-nyckel i Inställningar för obegränsad användning!',
      });
    }
    console.error('Weekly Review API Error:', error);
    res.status(500).json({ error: formatGeminiError(error) });
  }
});

// API 5: Auto-Parse Trades from Screenshot / Execution Log / Account Statement
app.post('/api/parse-trades-from-image', async (req, res) => {
  try {
    const { aiClient, keyType, freeQueriesRemaining } = resolveGenAI(req);
    const { imageBase64, imagesBase64, userNotes, timezoneMode = 'LOCAL' } = req.body;

    const rawImagesList: string[] = [];
    if (Array.isArray(imagesBase64) && imagesBase64.length > 0) {
      rawImagesList.push(...imagesBase64);
    } else if (imageBase64) {
      rawImagesList.push(imageBase64);
    }

    if (rawImagesList.length === 0) {
      return res.status(400).json({ error: 'Ingen skärmdump eller rapport-bild skickades.' });
    }

    const parts: any[] = [];

    rawImagesList.slice(0, 5).forEach((imgStr) => {
      if (typeof imgStr === 'string') {
        const rawClean = imgStr.replace(/^data:image\/\w+;base64,/, '').replace(/\s+/g, '');
        const match = rawClean.match(/^[A-Za-z0-9+/=]+/);
        const cleanBase64 = match ? match[0] : '';
        if (cleanBase64.length > 100) {
          parts.push({
            inlineData: {
              mimeType: 'image/png',
              data: cleanBase64,
            },
          });
        }
      }
    });

    let timezoneInstructions = '';
    if (timezoneMode === 'EST') {
      timezoneInstructions = `
IMPORTANT TIMEZONE DIRECTIVE (US EST Mode):
The screenshot timestamps are in US Eastern Time (EST/EDT, UTC-5/UTC-4).
Convert EST to Swedish local time (CET/CEST) by ADDING 6 HOURS (e.g., 09:35 EST becomes 15:35 CET, 03:30 PM EST becomes 21:30 CET).
Set "time" field to converted 24-hour CET time (HH:mm).`;
    } else if (timezoneMode === 'UTC') {
      timezoneInstructions = `
IMPORTANT TIMEZONE DIRECTIVE (UTC Mode):
The screenshot timestamps are in UTC.
Convert UTC to Swedish local time (CET/CEST) by ADDING 2 HOURS (e.g., 13:35 UTC becomes 15:35 CET).
Set "time" field to converted 24-hour CET time (HH:mm).`;
    } else {
      timezoneInstructions = `
IMPORTANT TIMEZONE DIRECTIVE (Local Swedish Time Mode - DEFAULT):
The screenshot timestamps are already in local Swedish / European time (or local user time), but may be written in 12-hour AM/PM format (e.g. "03:35:12 PM", "09:15 AM", "11:20 PM").
1. Read the execution timestamp directly from the screenshot.
2. If it is in 12-hour AM/PM format, convert it directly to 24-hour HH:mm format WITHOUT adding or subtracting any hours!
   Examples:
   - "03:35 PM" -> "15:35"
   - "09:15 AM" -> "09:15"
   - "11:45 PM" -> "23:45"
   - "12:10 PM" -> "12:10"
   - "12:05 AM" -> "00:05"
   - "15:35" -> "15:35"
3. DO NOT add 6 hours when in Local Time Mode! Keep exact local clock hour.`;
    }

    const promptText = `
You are an expert financial trade log OCR parser for trading platforms like Topstep, Tradovate, NinjaTrader, Rithmic, TradingView, Apex, MetaTrader (MT4/MT5), and Bybit/Binance.

${timezoneInstructions}

Accurately assign ICT Kill Zone based on the execution time (converted to CET or read in EST):
- "Asia Session (20-00 EST / 02-06 CET)": If execution time is between 20:00 - 00:00 EST (or 02:00 - 06:00 CET).
- "London Open (02-05 EST / 08-11 CET)": If execution time is between 02:00 - 05:00 EST (or 08:00 - 11:00 CET).
- "NY AM Session (09:30-11 EST / 15:30-17 CET)": If execution time is between 09:30 - 11:00 EST (or 15:30 - 17:00 CET).
- "NY PM Session (13:30-16 EST / 19:30-22 CET)": If execution time is between 13:30 - 16:00 EST (or 19:30 - 22:00 CET).
- "Outside Kill Zone": Any other time outside these exact session windows.

Examine the provided image(s) showing trade executions, fills, performance table, or account history statement.
Extract ALL distinct individual trades or round-trip execution entries visible in the screenshot(s).

For each extracted trade, determine:
1. symbol: Instrument ticker symbol (e.g. "NQ", "ES", "MNQ", "MES", "EURUSD", "BTCUSD", "XAUUSD").
2. type: "LONG" or "SHORT" (or Buy/Sell).
3. entryPrice: Entry price numeric value. If unknown, estimate from context or set 0.
4. exitPrice: Exit price numeric value. If unknown, estimate or set equal to entry.
5. stopLoss: Stop loss level if visible, or calculate approx.
6. takeProfit: Take profit level if visible.
7. pnlDollar: Net or Gross PnL in dollars or account currency. Positive for gain, negative for loss.
8. result: "WIN" if pnlDollar > 0, "LOSS" if pnlDollar < 0, "BREAKEVEN" if pnlDollar === 0.
9. date: YYYY-MM-DD format (extract exact year if visible in image like "March 19 2026" -> "2026-03-19", or use current year ${new Date().getFullYear()} if omitted).
10. time: HH:mm format in 24-hour local time (e.g. "15:35").
11. timeframe: Timeframe if visible (default "5m" if unknown).
12. ictConcepts: Array of ICT concepts if mentioned or visible on chart (e.g. ["Fair Value Gap (FVG)"], or default []).
13. killZone: Kill zone estimation based on 24h Swedish CET trade time.
14. notes: Short description/source note (e.g. "Topstep import").

User notes / instructions: ${userNotes || 'None'}

Return ONLY valid strict JSON format with this exact structure:
{
  "summary": "Found X trades from execution log.",
  "trades": [
    {
      "symbol": "NQ",
      "type": "LONG",
      "entryPrice": 18250.25,
      "exitPrice": 18275.50,
      "stopLoss": 18240.00,
      "takeProfit": 18275.50,
      "pnlDollar": 505.00,
      "result": "WIN",
      "date": "2026-07-30",
      "time": "15:35",
      "timeframe": "5m",
      "ictConcepts": ["Fair Value Gap (FVG)", "Silver Bullet"],
      "killZone": "NY Open / Silver Bullet (13-16 CET)",
      "notes": "Topstep import"
    }
  ]
}
`;

    parts.push({ text: promptText });

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: parts,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.1,
        maxOutputTokens: 8192,
      },
    });

    let rawText = (response.text || '').trim();
    // Clean codeblock markers if Gemini included them
    rawText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

    // Isolate valid JSON object boundaries if available
    const startIdx = rawText.indexOf('{');
    const endIdx = rawText.lastIndexOf('}');
    if (startIdx !== -1 && endIdx !== -1 && endIdx >= startIdx) {
      rawText = rawText.substring(startIdx, endIdx + 1);
    }

    let parsedJSON: any = {};
    let parseFailed = false;

    try {
      parsedJSON = JSON.parse(rawText);
    } catch (parseErr) {
      console.warn('Standard JSON.parse failed. Attempting trade salvage recovery...');
      parseFailed = true;

      // Salvage complete trade objects from truncated JSON stream
      const salvagedTrades: any[] = [];
      let depth = 0;
      let objStart = -1;

      for (let i = 0; i < rawText.length; i++) {
        const char = rawText[i];
        if (char === '{') {
          if (depth === 0) objStart = i;
          depth++;
        } else if (char === '}') {
          depth--;
          if (depth === 0 && objStart !== -1) {
            const objStr = rawText.substring(objStart, i + 1);
            try {
              const item = JSON.parse(objStr);
              if (item && (item.symbol || item.pnlDollar !== undefined || item.entryPrice !== undefined)) {
                // Ensure it's not the top-level outer wrapper object
                if (!item.trades) {
                  salvagedTrades.push(item);
                }
              }
            } catch (e) {
              // Ignore malformed individual object fragment
            }
            objStart = -1;
          }
        }
      }

      if (salvagedTrades.length > 0) {
        parsedJSON = {
          trades: salvagedTrades,
          partialWarning: `Visar ${salvagedTrades.length} identifierade trades. Svaret nådde maxgränsen, men alla fullständiga rader har återställts!`,
        };
        parseFailed = false;
      }
    }

    if (parseFailed || !parsedJSON.trades) {
      return res.status(500).json({
        error: 'Tolkningen misslyckades på grund av ofullständigt AI-svar. Försök ladda upp 1–2 skärmdumpar åt gången om du har många rader i tabellen.',
      });
    }

    res.json({
      ...parsedJSON,
      keyType,
      freeQueriesRemaining,
    });
  } catch (error: any) {
    if (error.message === 'FREE_QUERIES_EXHAUSTED') {
      return res.status(403).json({
        error: 'FREE_QUERIES_EXHAUSTED',
        message: 'Du har förbrukat dina 10 kostnadsfria provfrågor. Lägg till din egen gratis Gemini API-nyckel i Inställningar för obegränsad användning!',
      });
    }
    console.error('Parse Trades API Error:', error);
    res.status(500).json({ error: formatGeminiError(error) });
  }
});

// Vite / Static files middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 ICT Trading Partner server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
