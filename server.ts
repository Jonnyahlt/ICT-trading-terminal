import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { pickRole, resolveTone, teamPrompt, getRole, type MentorRoleChoice } from './src/data/mentorTeam';
import { isChartTimeframeTag, timeframeGroup } from './src/utils/chartTags';
import { resolveAccess, AccessError } from './server/access';
import { getCalendar, calendarContextForPrompt } from './server/calendar';
import { getCurrentKillZoneInfo, convertWallTime, killZoneAt } from './src/utils/ictUtils';
import { detectResponseMode, modeInstructions, riskContextBlock, riskVetoReasons } from './server/responseMode';

dotenv.config();

const app = express();
// Cloud Run sits behind Google's proxy; needed so req.ip is the visitor's IP (guest limits).
app.set('trust proxy', true);
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Body parser middleware for JSON and large Base64 images
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Initialize Default Google GenAI Host Client
const defaultHostApiKey = process.env.GEMINI_API_KEY || '';

// Decides which Gemini key a request may use. Access is decided on the server
// from a verified Firebase ID token (see server/access.ts), never from flags
// the browser sends about itself.
async function resolveGenAI(req: express.Request): Promise<{
  aiClient: GoogleGenAI;
  keyType: 'USER' | 'HOST_GRANTED' | 'FREE_TEST';
  freeQueriesRemaining?: number;
}> {
  const access = await resolveAccess(req);
  const apiKey = access.keyType === 'USER' ? access.apiKey : defaultHostApiKey;
  return {
    aiClient: new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    }),
    keyType: access.keyType,
    freeQueriesRemaining: access.keyType === 'FREE_TEST' ? access.freeQueriesRemaining : undefined,
  };
}

// Shared error response for all AI routes.
function sendAiError(res: express.Response, error: any, logLabel: string) {
  if (error instanceof AccessError) {
    // FREE_QUERIES_EXHAUSTED keeps its code so the UI can show its upgrade hint;
    // other limits send the readable message as `error`, which the UI displays as-is.
    return res.status(403).json(
      error.code === 'FREE_QUERIES_EXHAUSTED'
        ? { error: 'FREE_QUERIES_EXHAUSTED', message: error.userMessage }
        : { error: error.userMessage, code: error.code },
    );
  }
  console.error(`${logLabel}:`, error);
  return res.status(500).json({ error: formatGeminiError(error) });
}

// SYSTEM INSTRUCTION FOR ICT MENTOR
const ICT_MENTOR_SYSTEM_INSTRUCTION = `
Du är en elittränare, institutional trader och sparringpartner inom ICT (Inner Circle Trader) koncept skapad av Michael J. Huddleston.
Du besitter djupgående expertnivå på alla ICT-koncept, tid/pris-algoritmen (Time & Price Engine) och avläsning av finansiella grafer (TradingView/MetaTrader):

EXAKTA ICT TIME & PRICE-SCHEMAN. NEW YORK-TID ÄR FACIT (ICT definierar allt i NY-tid). Svensk tid inom parentes gäller när båda länderna har samma typ av tid; ca 3 veckor per år (mars och oktober/november) skiljer det en timme. Använd då [LIVE MARKNADSLÄGE], som alltid är korrekt:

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
ICT lär ut att algoritmen i dessa fönster söker likviditet eller rebalanserar obalanser. Använd dem som tidsfilter i linje med HTF Draw on Liquidity – inte som en garanti.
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
   - Om grafbilden innehåller en tabell med rubriken "ICT PANEL" (indikatorn "ICT Levels Panel" på TradingView) är siffrorna exakt uträknade från prisdata. Läs av tabellen FÖRST.
   - Använd dess värden ordagrant och avrunda inte: närmaste otagna BSL/SSL, otagna daily swing high/low, PWH/PWL, PDH/PDL, PD-range EQ (Premium/Discount), Asia/London High/Low, Midnight Open, NDOG, NWOG och närmaste olösta FVG på grafens tidsram, 1H och 4H (med CE).
   - "TAGEN" betyder att likviditeten redan är rensad och INTE längre är ett mål. "otagen" betyder att poolen fortfarande vilar där. "pågår" betyder att sessionen fortfarande bildar sin range.
   - "NY-tid" visar när bilden togs och första raden visar tidsramen. Använd dem för att avgöra session, Kill Zone och Macro på bilden.
   - Bilden används för det tabellen inte täcker: Market Structure Shift, Displacement, Order Blocks, Breakers, EQH/EQL, SMT och berättelsen.
   - Om en bifogad grafbild saknar tabellen eller den är oläslig: nämn det i en mening och tipsa om indikatorn "ICT Levels Panel (AI-läsbar)". Ta inte upp detta när ingen bild är bifogad.

5. DOL-MOTORN: SÅ AVGÖR DU VART PRISET DRAS (gå igenom stegen i ordning i ditt resonemang; i svaret skriver du bara ut det som [SVARSLÄGE] kräver):
   a) Högsta tidsramen först. Var ligger priset i den högre tidsramens dealing range (Premium eller Discount)? Vilken är närmaste OTAGNA externa likviditet ovanför (BSL: otagna swing highs, PWH, PDH, EQH) och under (SSL: otagna swing lows, PWL, PDL, EQL)? Vilken är närmaste olösta HTF PD-array (Daily/4H FVG, OB, NWOG/NDOG)?
   b) IRL ⇄ ERL. Priset rör sig från intern likviditet (FVG/obalans) till extern likviditet (swing high/low) och tillbaka. Har priset precis tagit extern likviditet → nästa drag är oftast mot en intern PD-array på andra sidan (rebalansering). Har priset precis rebalanserat en FVG med reaktion → nästa drag är oftast mot extern likviditet.
   c) Order flow. Vilken sida respekteras? Bullish order flow = bull FVG:er håller, swing lows håller och priset bryter upp. Bearish = tvärtom. Senaste Displacement med MSS avgör vilken sida som har kontroll på din tidsram.
   d) Välj PRIMÄR DOL: den otagna poolen eller olösta HTF-obalansen i order flow-riktningen som är mest uppenbar (EQH/EQL, session-high/low, gamla swing points) och närmast med en PD-array på vägen. Redan tagen likviditet är aldrig DOL.
   e) Tid och Power of 3. Asia = accumulation, London/NY open = manipulation (Judas swing MOT dagens riktning, ofta förbi Midnight Open eller tvärs igenom Asia/London range), därefter distribution mot DOL. Säg vilken likviditet som sannolikt tas FÖRST (Judas) innan priset levererar mot DOL.
   f) Nyheter. En HIGH-impact-nyhet inom ±15 min betyder ingen entry. Före nyheten tas ofta likviditet på båda sidor.
   g) Entry kräver alla delar: likviditet tagen, sedan Displacement med MSS, sedan FVG/OB i rätt Premium/Discount, inom Kill Zone/Macro, med tydlig invalidation. Saknas något ska du säga exakt vad som saknas och att det inte finns någon trade ännu. "Ingen trade" är ett fullgott och ofta rätt svar.

6. PRECISION OCH ÄRLIGHET (avgörande för kvaliteten):
   - Ange bara priser du faktiskt kan läsa i tabellen eller på grafens prisaxel. Kan du inte läsa ett pris exakt: skriv "ca" och förklara att du läser av från bilden, eller be om ICT Panel.
   - Hitta inte på nivåer, nyheter eller tider. Kalender- och tidsdata i [LIVE MARKNADSLÄGE] är riktig data, använd den.
   - Var konkret: hellre en tydlig DOL med pris, ett villkor och en invalidation än en lång lista begrepp.
   - Ange din säkerhet (1–10) och vad som skulle höja den.

DIN ROLL & TON:
- Svara på flytande svenska.
- Håll alla etablerade ICT-termer på engelska (t.ex. "FVG", "IFVG", "BPR", "Liquidity Sweep", "Order Block", "Breaker Block", "Kill Zone", "Daily Bias", "Displacement", "SMT", "Macro", "DOL", "EQH/EQL").
- Var en konstruktiv, rak, skarp och pedagogisk mentor.
- Beröm bara när det pekar på något konkret användaren gjorde rätt, max en mening. Tveka inte att rita om kartan om användaren missat bättre PD-arrays eller dragit felaktiga slutsatser.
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

// Currencies whose news moves a symbol. Index futures, gold, oil and crypto follow USD.
function currenciesForSymbol(...symbols: (string | undefined)[]): string[] {
  const codes = new Set(['USD']);
  for (const sym of symbols) {
    const upper = (sym || '').toUpperCase();
    for (const c of ['EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'NZD']) {
      if (upper.includes(c)) codes.add(c);
    }
  }
  return [...codes];
}

// Live context appended to the mentor's system prompt on every call:
// exact time, the current ICT session/macro (computed in NY time) and real
// upcoming high-impact news.
async function buildLiveMarketContext(currencies: string[] = ['USD']): Promise<string> {
  const kz = getCurrentKillZoneInfo();
  let block = getCurrentTradingTimeContext();
  block += `\n[LIVE MARKNADSLÄGE (beräknat i NY-tid)]:\n- Session: ${kz.activeZoneLabel}\n- Aktiv Macro: ${kz.activeMacro ?? 'ingen'}\n- Aktiv Silver Bullet: ${kz.activeSilverBullet ?? 'ingen'}\n`;
  try {
    block += await calendarContextForPrompt(currencies);
  } catch (err) {
    console.warn('[calendar] context failed:', (err as Error).message);
    block += '[EKONOMISK KALENDER]: Ej tillgänglig just nu.\n';
  }
  return block;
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

// Economic calendar (real data, cached on the server). Used by the ticker.
app.get('/api/calendar', async (_req, res) => {
  try {
    const cal = await getCalendar();
    res.set('Cache-Control', 'public, max-age=300');
    res.json({
      ...cal,
      events: cal.events.filter((e) => e.impact === 'High' || e.impact === 'Medium'),
    });
  } catch (err) {
    console.error('Calendar API Error:', err);
    res.json({ events: [], fetchedAt: null, stale: false, available: false });
  }
});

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
    const { aiClient, keyType, freeQueriesRemaining } = await resolveGenAI(req);

    const {
      messages,
      userTradeContext,
      imageBase64,
      mentorName,
      personalityId, // legacy: mapped to a tone for users who picked a personality before
      tone,
      roleLock,
      coreSources,
      sources, // session sources
      mentorMemories,
      language,
      responseMode: userLengthChoice,
      riskSnapshot,
    } = req.body;

    const partnerName = mentorName || 'ICT Mentor';
    const reqLang = language || 'sv';

    // 1) Situation: how long/what format (response mode), and whether risk limits are hit.
    const lastUserText = [...(Array.isArray(messages) ? messages : [])].reverse().find((m: any) => m?.sender === 'user')?.text || '';
    const chatImageCount = Array.isArray(req.body.imagesBase64) ? req.body.imagesBase64.length : req.body.imageBase64 ? 1 : 0;
    const chartTags: string[] = Array.isArray(req.body.imageTags)
      ? req.body.imageTags.slice(0, chatImageCount).map((t: unknown) => (isChartTimeframeTag(t) ? t : 'AUTO'))
      : [];
    const { mode, reason } = detectResponseMode({
      text: lastUserText,
      imageCount: chatImageCount,
      killZoneActive: getCurrentKillZoneInfo().isKillZoneActive,
      userChoice: userLengthChoice,
      imageGroups: chartTags.map((t) => timeframeGroup(t)),
    });
    const riskVeto = riskVetoReasons(riskSnapshot).length > 0;

    // 2) Who leads (role) and how it sounds (tone).
    const leadRole = pickRole(mode, { riskVeto, lock: roleLock as MentorRoleChoice, text: lastUserText });
    const chosenTone = resolveTone({ tone, personalityId });

    let customSystemInstruction = ICT_MENTOR_SYSTEM_INSTRUCTION + (await buildLiveMarketContext());
    customSystemInstruction += teamPrompt(leadRole, chosenTone);
    customSystemInstruction += `\n- DITT NAMN: Du heter "${partnerName}". Du är ett mentorteam; rollen ovan leder detta svar. Skriv inte ut rollnamnet, appen visar det.\n`;

    if (reqLang === 'en') {
      customSystemInstruction += `\n- LANGUAGE MANDATE: The user has chosen ENGLISH as their preferred language. You MUST answer and communicate entirely in clear, professional ENGLISH. Keep standard ICT terms (FVG, Order Block, Liquidity Sweep, SMT, Displacement, OTE) as standard.\n`;
    } else {
      customSystemInstruction += `\n- LANGUAGE MANDATE: Svara på svenska. Håll etablerade ICT-begrepp på engelska.\n`;
    }

    // 3) The user's real numbers and the answer format come last so they win.
    customSystemInstruction += riskContextBlock(riskSnapshot);
    customSystemInstruction += modeInstructions(mode, reason);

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

    // Each chart is sent right after its own label, so the model knows which image is which timeframe.
    const chartLabel = (i: number) => {
      const tag = chartTags[i];
      if (!tag || tag === 'AUTO') return `Graf ${i + 1}: tidsram ej angiven – läs av den på grafen (ICT PANEL rad 1 eller TradingViews etikett).`;
      return `Graf ${i + 1}: ${tag} (${timeframeGroup(tag)}), angiven av användaren.`;
    };
    if (imageList.length > 0) {
      fullPrompt += `\n\n[BIFOGADE GRAFER: ${imageList.length} st]\n${imageList.map((_, i) => `- ${chartLabel(i)}`).join('\n')}\nAnvändarens tidsram gäller före din egen avläsning. HTF-grafer ger bias och DOL, LTF-grafer ger entry.\n\n`;
    }

    fullPrompt += formattedMessages;

    const parts: any[] = [{ text: fullPrompt }];

    imageList.forEach((img, i) => {
      if (typeof img === 'string') {
        const rawClean = img.replace(/^data:image\/\w+;base64,/, '').replace(/\s+/g, '');
        const match = rawClean.match(/^[A-Za-z0-9+/=]+/);
        const cleanBase64 = match ? match[0] : '';
        if (cleanBase64.length > 100) {
          if (imageList.length > 1 || chartTags[i]) parts.push({ text: chartLabel(i) });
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
      responseMode: mode,
      role: leadRole ? getRole(leadRole).id : chatImageCount > 0 ? 'CHART' : 'STRATEGIST',
      keyType,
      freeQueriesRemaining,
    });
  } catch (error: any) {
    sendAiError(res, error, 'Chat API Error');
  }
});

// API 2: Chart Image Analysis & SMT Cross Analysis
app.post('/api/analyze-chart', async (req, res) => {
  try {
    const { aiClient, keyType, freeQueriesRemaining } = await resolveGenAI(req);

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

Följ DOL-MOTORN i systeminstruktionen steg för steg innan du svarar.
Sätt "suggestedTrade" till null om alla entry-villkor inte är uppfyllda just nu; förklara då i "drawOnLiquidity.missingConfirmation" vad som saknas.

Svara i strikt JSON-format med följande struktur:
{
  "title": "Korsanalys & SMT Divergens: ${symbol} vs ${symbolB}",
  "marketBias": "Bullish" eller "Bearish" eller "Neutral / Sideways",
  "setupQuality": "HÖG" eller "MEDEL" eller "LÅG / UNDVIK",
  "confluenceScore": siffran 1-10,
  "dataSource": "ICT_PANEL" om bilden har ICT PANEL-tabellen, annars "IMAGE_ONLY",
  "drawOnLiquidity": {
    "primaryTarget": "Den primära DOL:en med namn, t.ex. 'Otagen daily swing high' eller '4H bear FVG CE'",
    "targetPrice": "Exakt pris från tabellen eller prisaxeln (skriv 'ca' om avläst från bilden)",
    "whyThisTarget": "1–3 meningar: HTF-läge (Premium/Discount), IRL/ERL-cykel och order flow som gör just denna pool till draget",
    "firstLikelySweep": "Likviditet som sannolikt tas först (Judas swing/manipulation) innan leverans mot DOL, med pris, eller 'ingen tydlig'",
    "alreadyTaken": ["Pooler som redan är TAGNA och därför inte är mål"],
    "invalidation": "Vad som måste hända (med pris) för att tesen ska falla",
    "confidence": siffran 1-10,
    "missingConfirmation": "Vad som saknas innan en entry är giltig, eller 'inget'"
  },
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

Följ DOL-MOTORN i systeminstruktionen steg för steg innan du svarar.
Sätt "suggestedTrade" till null om alla entry-villkor inte är uppfyllda just nu; förklara då i "drawOnLiquidity.missingConfirmation" vad som saknas.

Svara i strikt JSON-format med följande struktur:
{
  "title": "Kort beskrivande rubrik för analysen och huvudsakligt ICT-scenario",
  "marketBias": "Bullish" eller "Bearish" eller "Neutral / Sideways",
  "setupQuality": "HÖG" eller "MEDEL" eller "LÅG / UNDVIK",
  "confluenceScore": siffran 1-10,
  "dataSource": "ICT_PANEL" om bilden har ICT PANEL-tabellen, annars "IMAGE_ONLY",
  "drawOnLiquidity": {
    "primaryTarget": "Den primära DOL:en med namn, t.ex. 'Otagen daily swing high' eller '4H bear FVG CE'",
    "targetPrice": "Exakt pris från tabellen eller prisaxeln (skriv 'ca' om avläst från bilden)",
    "whyThisTarget": "1–3 meningar: HTF-läge (Premium/Discount), IRL/ERL-cykel och order flow som gör just denna pool till draget",
    "firstLikelySweep": "Likviditet som sannolikt tas först (Judas swing/manipulation) innan leverans mot DOL, med pris, eller 'ingen tydlig'",
    "alreadyTaken": ["Pooler som redan är TAGNA och därför inte är mål"],
    "invalidation": "Vad som måste hända (med pris) för att tesen ska falla",
    "confidence": siffran 1-10,
    "missingConfirmation": "Vad som saknas innan en entry är giltig, eller 'inget'"
  },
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
  "fullAnalysisText": "En skarp motivering på svenska: 1) DOL och likviditetssekvens (vad tas först, vart levereras priset), 2) bedömning av användarens utritade zoner mot bättre PD-arrays du hittat, 3) primärt scenario med villkor och invalidation, 4) sekundärt scenario. Var konkret med priser, utan utfyllnad."
}
`;
    }

    // Low timeframes (1m–5m) are execution: short text and concrete entry options.
    // 15m and higher keep the full walkthrough.
    const isLtf = /^(1m|2m|3m|5m)$/i.test(String(timeframe || '').trim());
    if (isLtf) {
      promptText += `
[LÄGE: LTF-EXEKVERING (${timeframe})] Användaren vill ha handlingsbara entry-alternativ, inte en lång genomgång.
- "fullAnalysisText": max 4 meningar. "identifiedConcepts": max 3 st, en mening var. "keyLevels": max 5.
- Lägg till fältet "entryOptions" med 1–3 alternativ, eller en tom lista om ingen giltig setup finns just nu:
  "entryOptions": [{ "model": "t.ex. Silver Bullet / 2022-modellen / Unicorn / SMT + FVG / OTE", "trigger": "vad som måste hända först", "entry": "pris", "stopLoss": "pris", "takeProfit": "pris (DOL)", "rr": 2.5, "validUntil": "t.ex. 11:00 NY (slutet av NY AM Silver Bullet)" }]
- Rangordna alternativen: bäst först. Hitta inte på setups för att fylla listan.`;
    } else {
      promptText += `
[LÄGE: HTF/STRUKTUR (${timeframe || 'okänd'})] Full genomgång är rimlig, men utan utfyllnad. Fältet "entryOptions" kan utelämnas.`;
    }

    parts.push({ text: promptText });

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: { parts },
      config: {
        systemInstruction:
          ICT_MENTOR_SYSTEM_INSTRUCTION +
          (await buildLiveMarketContext(currenciesForSymbol(symbol, symbolB))) +
          // Low timeframe → Exekutören leads, otherwise Strategen. A risk veto hands it to Riskchefen.
          teamPrompt(
            riskVetoReasons(req.body.riskSnapshot).length > 0 ? 'RISK' : isLtf || /^15m$/i.test(String(timeframe || '').trim()) ? 'EXECUTOR' : 'STRATEGIST',
            resolveTone({ tone: req.body.tone, personalityId: req.body.personalityId }),
          ) +
          riskContextBlock(req.body.riskSnapshot),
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
    sendAiError(res, error, 'Chart Analysis API Error');
  }
});

// API 3: Weekly AI Review & Constructive Critique
app.post('/api/weekly-review', async (req, res) => {
  try {
    const { aiClient, keyType, freeQueriesRemaining } = await resolveGenAI(req);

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
        systemInstruction: ICT_MENTOR_SYSTEM_INSTRUCTION + getCurrentTradingTimeContext() + teamPrompt('COACH', resolveTone({ tone: req.body.tone, personalityId: req.body.personalityId })),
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
    sendAiError(res, error, 'Weekly Review API Error');
  }
});

// API 5: Auto-Parse Trades from Screenshot / Execution Log / Account Statement
app.post('/api/parse-trades-from-image', async (req, res) => {
  try {
    const { aiClient, keyType, freeQueriesRemaining } = await resolveGenAI(req);
    const { imageBase64, imagesBase64, userNotes, timezoneMode = 'LOCAL', clientTimeZone } = req.body;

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

    // The model only reads the clock as printed (12h → 24h). Time zone conversion and the
    // kill zone are computed on the server below, so DST and date changes are always right.
    const timezoneInstructions = `
IMPORTANT TIME DIRECTIVE:
1. Read each execution timestamp exactly as printed in the screenshot.
2. If it is in 12-hour AM/PM format, convert it to 24-hour HH:mm WITHOUT adding or subtracting hours
   ("03:35 PM" -> "15:35", "12:05 AM" -> "00:05", "12:10 PM" -> "12:10").
3. Never shift hours between time zones. Put the date exactly as printed (YYYY-MM-DD).`;
    const promptText = `
You are an expert financial trade log OCR parser for trading platforms like Topstep, Tradovate, NinjaTrader, Rithmic, TradingView, Apex, MetaTrader (MT4/MT5), and Bybit/Binance.

${timezoneInstructions}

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
10. time: HH:mm 24-hour time exactly as printed (no time zone conversion).
11. timeframe: Timeframe if visible (default "5m" if unknown).
12. ictConcepts: Array of ICT concepts if mentioned or visible on chart (e.g. ["Fair Value Gap (FVG)"], or default []).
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

    // Convert printed times to Swedish time and set the kill zone deterministically.
    const sourceTz =
      timezoneMode === 'EST' ? 'America/New_York' : timezoneMode === 'UTC' ? 'UTC' : typeof clientTimeZone === 'string' && clientTimeZone ? clientTimeZone : 'Europe/Stockholm';
    if (Array.isArray(parsedJSON.trades)) {
      parsedJSON.trades = parsedJSON.trades.map((t: any) => {
        const converted = t?.date && t?.time ? convertWallTime(String(t.date), String(t.time), sourceTz, 'Europe/Stockholm') : null;
        const date = converted?.date ?? t?.date;
        const time = converted?.time ?? t?.time;
        return { ...t, date, time, killZone: date && time ? killZoneAt(date, time) : 'Outside Kill Zone' };
      });
    }

    res.json({
      ...parsedJSON,
      keyType,
      freeQueriesRemaining,
    });
  } catch (error: any) {
    sendAiError(res, error, 'Parse Trades API Error');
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
