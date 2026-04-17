import { useState, useEffect, useRef, useCallback } from "react";

// ── CONFIG ────────────────────────────────────────────────────────────────────
const AZURE_KEY = import.meta.env.VITE_AZURE_KEY;
const AZURE_REGION = "westus2";
const AZURE_TTS_URL = `https://${AZURE_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`;
const AZURE_STT_URL = `https://${AZURE_REGION}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=he-IL&format=detailed`;
const AZURE_VOICE = "he-IL-AvriNeural";

// ── VOCAB DATABASE ────────────────────────────────────────────────────────────
const VOCAB = {
  "A1 — Materials": [
    { heb: "מתכת", pron: "me-TAL-et", eng: "Metal", notes: "General term for any metal" },
    { heb: "פח", pron: "pach", eng: "Sheet metal", notes: "Thin sheet — core material of the trade" },
    { heb: "פלדה", pron: "pel-A-da", eng: "Steel", notes: "Most common base material" },
    { heb: "נירוסטה", pron: "nee-ROS-ta", eng: "Stainless steel", notes: "The everyday shop term — use this one" },
    { heb: "אלומיניום", pron: "a-loo-MIN-yum", eng: "Aluminum", notes: "Very common; same as English" },
    { heb: "נחושת", pron: "ne-CHO-shet", eng: "Copper", notes: "Used in HVAC and electrical work" },
    { heb: "ברזל", pron: "bar-ZEL", eng: "Iron / steel (generic)", notes: "Colloquially used for steel" },
    { heb: "גיליון", pron: "gi-li-YON", eng: "Sheet (single piece)", notes: "One sheet of material" },
    { heb: "עובי", pron: "O-vi", eng: "Thickness / gauge", notes: "e.g. עובי 2 מ\"מ = 2mm thick" },
    { heb: "מלאי", pron: "mil-AY", eng: "Inventory / stock", notes: "Materials on hand in the shop" },
    { heb: "חומר גלם", pron: "cho-MER GO-lem", eng: "Raw material", notes: "Stock before any processing" },
  ],
  "A2 — Hand Tools": [
    { heb: "פטיש", pron: "pa-TISH", eng: "Hammer", notes: "Standard shop hammer" },
    { heb: "קליבר", pron: "ka-LEE-ver", eng: "Caliper / vernier", notes: "Most common shop term" },
    { heb: "סרגל", pron: "sar-GEL", eng: "Ruler / straight edge", notes: "Metal ruler for marking" },
    { heb: "פלס", pron: "fa-LAS", eng: "Level", notes: "Spirit level" },
    { heb: "טייסק", pron: "TAY-sek", eng: "Square / try square", notes: "For checking 90° angles" },
    { heb: "מקדח", pron: "mak-DE-ach", eng: "Drill / drill bit", notes: "Can mean drill press or bit" },
    { heb: "לחתוך", pron: "lich-TOCH", eng: "To cut", notes: "Core verb for all cutting" },
    { heb: "לכופף", pron: "le-ku-FEF", eng: "To bend", notes: "Core verb for bending" },
    { heb: "לסמן", pron: "lis-MEN", eng: "To mark / scribe", notes: "Marking out before cutting" },
    { heb: "שיפצר", pron: "sheef-TZER", eng: "File (metal file)", notes: "For deburring edges" },
  ],
  "A3 — Machinery": [
    { heb: "פרס בריק", pron: "PRES BREEK", eng: "Press brake", notes: "Primary bending machine" },
    { heb: "מכבש", pron: "mach-BASH", eng: "Press", notes: "Any press machine" },
    { heb: "גיליוטינה", pron: "gil-yo-TEE-na", eng: "Guillotine / shear", notes: "Sheet metal shear" },
    { heb: "לייזר", pron: "LAY-zer", eng: "Laser (machine)", notes: "Shorthand used on the floor" },
    { heb: "מכונת ניקוב", pron: "me-cho-NAT ni-KOV", eng: "Punch press", notes: "CNC or manual punching" },
    { heb: "מכונת ספוט", pron: "me-cho-NAT SPOT", eng: "Spot welder", notes: "Resistance spot welding" },
    { heb: "מלגזה", pron: "mal-ge-ZA", eng: "Forklift", notes: "Essential for moving stock" },
    { heb: "תקלה", pron: "tak-LA", eng: "Malfunction / fault", notes: "יש תקלה = there's a fault" },
    { heb: "תחזוקה", pron: "tach-zu-KA", eng: "Maintenance", notes: "Regular maintenance" },
    { heb: "כיול", pron: "ki-YUL", eng: "Calibration", notes: "Daily/weekly calibration" },
    { heb: "עצירת חירום", pron: "atzi-RAT chi-RUM", eng: "Emergency stop", notes: "The e-stop — critical" },
  ],
  "A4 — Processes": [
    { heb: "ייצור", pron: "yit-ZUR", eng: "Production / fabrication", notes: "The overall making process" },
    { heb: "כיפוף", pron: "kee-POOF", eng: "Bending", notes: "The bending process" },
    { heb: "חיתוך", pron: "chi-TUCH", eng: "Cutting", notes: "General term for all cutting" },
    { heb: "ריתוך", pron: "ri-TUCH", eng: "Welding", notes: "All welding types" },
    { heb: "ריתוך MIG", pron: "ri-TUCH MIG", eng: "MIG welding", notes: "Most common in fabrication" },
    { heb: "ריתוך TIG", pron: "ri-TUCH TIG", eng: "TIG welding", notes: "Precision/stainless welding" },
    { heb: "ניקוב", pron: "ni-KOV", eng: "Punching", notes: "Hole punching operation" },
    { heb: "גזירה", pron: "ge-zee-RA", eng: "Shearing", notes: "Cutting with shear/guillotine" },
    { heb: "הרכבה", pron: "har-ka-VA", eng: "Assembly", notes: "Assembling components" },
    { heb: "גימור", pron: "gi-MUR", eng: "Finishing", notes: "Final surface finishing" },
    { heb: "זווית", pron: "za-VIT", eng: "Angle", notes: "The bend angle" },
  ],
  "A5 — Drawings": [
    { heb: "שרטוט", pron: "sir-TUT", eng: "Technical drawing", notes: "The blueprint for a part" },
    { heb: "מידות", pron: "mee-DOT", eng: "Dimensions", notes: "All measurements on a part" },
    { heb: "סובלנות", pron: "sov-la-NUT", eng: "Tolerance", notes: "The permitted variation" },
    { heb: "קנה מידה", pron: "ka-NE mee-DA", eng: "Scale", notes: "Drawing scale e.g. 1:10" },
    { heb: "פריסה", pron: "pree-SA", eng: "Flat pattern / unfold", notes: "Flat development of bent part" },
    { heb: "קובץ", pron: "KO-vetz", eng: "File (digital)", notes: "CAD/CNC file" },
  ],
  "A6 — Quality": [
    { heb: "איכות", pron: "ee-CHUT", eng: "Quality", notes: "Core word" },
    { heb: "בקרת איכות", pron: "bik-RAT ee-CHUT", eng: "Quality control", notes: "Also QC" },
    { heb: "בדיקה", pron: "be-dee-KA", eng: "Inspection / check", notes: "A quality check" },
    { heb: "מאושר", pron: "me-u-SHAR", eng: "Approved / passed", notes: "Part passed inspection" },
    { heb: "נדחה", pron: "nid-CHA", eng: "Rejected", notes: "Part failed inspection" },
    { heb: "פגם", pron: "pe-GEM", eng: "Defect / flaw", notes: "A defect in the part" },
    { heb: "גרט", pron: "grat", eng: "Scrap", notes: "Unusable / rejected part" },
    { heb: "תיקון", pron: "ti-KUN", eng: "Rework / repair", notes: "Fixing a rejected part" },
  ],
  "A7 — Safety": [
    { heb: "בטיחות", pron: "bi-ta-CHUT", eng: "Safety", notes: "The most important section" },
    { heb: "ממונה בטיחות", pron: "me-mu-NE bi-ta-CHUT", eng: "Safety officer", notes: "Your designation" },
    { heb: "ציד\"א", pron: "tzee-DA", eng: "PPE", notes: "Personal protective equipment" },
    { heb: "כפפות", pron: "kfa-FOT", eng: "Gloves", notes: "Work gloves" },
    { heb: "סכנה", pron: "sa-ka-NA", eng: "Danger", notes: "Critical hazard word" },
    { heb: "אזהרה", pron: "az-ha-RA", eng: "Warning", notes: "On signs and verbal" },
    { heb: "תאונת עבודה", pron: "ta-u-NAT a-vo-DA", eng: "Work accident", notes: "Report immediately" },
    { heb: "מטף", pron: "ma-TAF", eng: "Fire extinguisher", notes: "Know all locations" },
  ],
  "B1 — Floor Mgmt": [
    { heb: "מנהל ייצור", pron: "me-na-HEL yit-ZUR", eng: "Production manager", notes: "Your role title" },
    { heb: "ראש צוות", pron: "ROSH tza-VAT", eng: "Team leader", notes: "Senior tradesperson" },
    { heb: "משמרת", pron: "mish-ME-ret", eng: "Shift", notes: "Work shift" },
    { heb: "תפוקה", pron: "te-pu-KA", eng: "Output / productivity", notes: "How much the team produces" },
    { heb: "יעד", pron: "ya-ED", eng: "Target / goal", notes: "Daily/weekly target" },
    { heb: "פיגור", pron: "pi-GUR", eng: "Delay / backlog", notes: "When jobs are running behind" },
    { heb: "השבתה", pron: "hash-ba-TA", eng: "Downtime", notes: "Machine or production downtime" },
    { heb: "עבודה דחופה", pron: "a-vo-DA de-chu-FA", eng: "Urgent job", notes: "Rush order" },
  ],
  "B2 — HR": [
    { heb: "גיוס", pron: "gi-US", eng: "Recruitment / hiring", notes: "The recruitment process" },
    { heb: "ראיון", pron: "re-a-YON", eng: "Interview", notes: "Job interview" },
    { heb: "שכר", pron: "sa-CHAR", eng: "Salary / wage", notes: "Monthly or hourly pay" },
    { heb: "שעות נוספות", pron: "sha-OT no-sa-FOT", eng: "Overtime", notes: "Extra hours" },
    { heb: "חופשה", pron: "chuf-SHA", eng: "Vacation / leave", notes: "Annual leave" },
    { heb: "הערכת ביצועים", pron: "ha-a-ra-KAT bi-tzu-IM", eng: "Performance review", notes: "Formal evaluation" },
    { heb: "התראה", pron: "ha-ta-RA", eng: "Warning", notes: "Formal warning" },
    { heb: "פיטורים", pron: "pi-tu-RIM", eng: "Termination / firing", notes: "Dismissal" },
    { heb: "תקופת ניסיון", pron: "te-ku-FAT ni-sa-YON", eng: "Probationary period", notes: "Trial period" },
  ],
  "B5 — Everyday": [
    { heb: "בסדר", pron: "be-SE-der", eng: "OK / understood / fine", notes: "Most useful word in Hebrew" },
    { heb: "יאללה", pron: "YAL-la", eng: "Let's go / come on / hurry up", notes: "Very common on the floor" },
    { heb: "רגע", pron: "RE-ga", eng: "One moment / wait", notes: "Said constantly" },
    { heb: "עכשיו", pron: "ach-SHAV", eng: "Now", notes: "Do it now" },
    { heb: "מה קורה?", pron: "ma ko-RE?", eng: "What's happening?", notes: "Common greeting / status check" },
    { heb: "אין בעיה", pron: "EYN be-a-YA", eng: "No problem", notes: "Reassurance phrase" },
    { heb: "גמרתי", pron: "ga-MAR-ti", eng: "I'm done / finished", notes: "Reporting task complete" },
    { heb: "בדיוק", pron: "be-di-YUK", eng: "Exactly", notes: "Agreement / confirmation" },
    { heb: "ראש גדול", pron: "ROSH ga-DOL", eng: "Initiative / going beyond", notes: "A compliment in Israeli culture" },
  ],
};

const PHRASES = {
  "Shop Floor": [
    { heb: "מה המצב בקו?", pron: "ma ha-ma-TZAV ba-KAV?", eng: "What's the status on the line?" },
    { heb: "יש פיגור בהזמנה הזאת", pron: "yesh pi-GUR ba-haz-ma-NA ha-ZOT", eng: "There's a delay on this order" },
    { heb: "צריך לעמוד ביעד היום", pron: "tza-RICH la-a-MOD be-ya-ED ha-YOM", eng: "We need to meet the target today" },
    { heb: "המכונה בתקלה", pron: "ha-me-cho-NA be-tak-LA", eng: "The machine has a fault" },
    { heb: "נגמר החומר", pron: "nig-MAR ha-cho-MER", eng: "The material ran out" },
    { heb: "יש טעות בשרטוט", pron: "yesh ta-UT ba-sir-TUT", eng: "There's an error in the drawing" },
  ],
  "Machinery": [
    { heb: "צריך לכייל את הפרס בריק", pron: "tza-RICH le-ka-YEL et ha-PRES BREEK", eng: "Need to calibrate the press brake" },
    { heb: "עצור! כפתור חירום!", pron: "a-TOR! kaf-TOR chi-RUM!", eng: "Stop! Emergency button!" },
    { heb: "מי מפעיל את הלייזר היום?", pron: "mi maf-IL et ha-LAY-zer ha-YOM?", eng: "Who is operating the laser today?" },
    { heb: "יש תקלה בתוכנת ה-CNC", pron: "yesh tak-LA be-toch-NAT", eng: "There's a software fault in the CNC" },
  ],
  "Quality": [
    { heb: "החלק הזה נדחה", pron: "ha-CHE-lek ha-ZE nid-CHA", eng: "This part is rejected" },
    { heb: "יש פגם בריתוך", pron: "yesh PE-gem ba-ri-TUCH", eng: "There is a defect in the weld" },
    { heb: "הסובלנות חורגת", pron: "ha-sov-la-NUT cho-RE-get", eng: "The tolerance is exceeded" },
    { heb: "לשלוח לתיקון", pron: "lish-LO-ach le-ti-KUN", eng: "Send it for rework" },
  ],
  "Safety": [
    { heb: "חובה לחבוש קסדה באזור הזה", pron: "cho-VA lich-BOSH kas-DA", eng: "Hard hat mandatory in this area" },
    { heb: "אסור לעבוד בלי ציד\"א", pron: "a-SUR la-a-VOD bil-I tzee-DA", eng: "Forbidden to work without PPE" },
    { heb: "היכן מטפי האש?", pron: "HEY-chan mat-FEY ha-ESH?", eng: "Where are the fire extinguishers?" },
    { heb: "יש תאונת עבודה — לדווח מיד", pron: "yesh ta-u-NAT a-vo-DA", eng: "Work accident — report immediately" },
  ],
  "HR & Admin": [
    { heb: "הוא בתקופת ניסיון", pron: "hu be-te-ku-FAT ni-sa-YON", eng: "He is on probationary period" },
    { heb: "צריך לכתוב לו התראה", pron: "tza-RICH lich-TOV lo ha-ta-RA", eng: "Need to give him a written warning" },
    { heb: "מתי ההערכה שלו?", pron: "ma-TAY ha-ha-a-ra-KA she-LO?", eng: "When is his review?" },
    { heb: "האספקה מתעכבת ביומיים", pron: "ha-as-pa-KA mit-a-KE-vet", eng: "The delivery is delayed by two days" },
  ],
};

const SCENARIOS = [
  "Start your morning shift. Ask the team leader for a production status update.",
  "The press brake is making a strange noise. Tell your supervisor there may be a fault.",
  "A new worker isn't wearing safety glasses. Tell them PPE is mandatory.",
  "A batch of parts has been rejected. Tell the worker they need rework.",
  "A customer order is behind schedule. Explain the delay to your manager.",
  "Ask a worker how long until they finish their current job.",
  "You need to order more stainless steel sheet. Talk to your supplier.",
  "A worker reports a minor workplace incident. Walk through how to report it.",
  "You're doing a performance review. Give feedback on productivity and quality.",
  "Shift handover is in 30 minutes. Tell the team to complete their work orders.",
];


const CONV_SCENARIOS = [
  { title: "Morning Briefing", setup: "You are the shift supervisor arriving at the shop. Your team leader is Dani. Start the morning briefing.", he: "בוקר טוב" },
  { title: "Material Shortage", setup: "You discover you're out of stainless steel sheet mid-job. Talk to Dani about it.", he: "אין נירוסטה" },
  { title: "Machine Down", setup: "The press brake just stopped working. Report it to Dani and discuss what to do.", he: "הפרס בריק לא עובד" },
  { title: "Urgent Order", setup: "A rush order just came in. Discuss priorities with Dani.", he: "יש הזמנה דחופה" },
  { title: "Quality Problem", setup: "A batch of parts failed inspection. Talk to Dani about what happened.", he: "יש בעיה באיכות" },
  { title: "New Worker", setup: "A new apprentice started today. Talk to Dani about getting them set up.", he: "יש חניך חדש" },
  { title: "End of Shift", setup: "Shift is ending. Do the handover with Dani — what's done, what's pending.", he: "סוף משמרת" },
  { title: "Safety Incident", setup: "A minor safety incident just happened on the floor. Talk it through with Dani.", he: "היה אירוע בטיחות" },
];


// ── AZURE TTS ─────────────────────────────────────────────────────────────────
async function speakWithAzure(text, onStart, onEnd) {
  try {
    onStart?.();
    const clean = text
      .replace(/\*\*/g, "").replace(/\*/g, "")
      .replace(/#{1,6}\s/g, "").replace(/`/g, "")
      .substring(0, 2000);

    const segments = clean.split(/(\s*[\u0590-\u05FF][^\u0000-\u007F\s]*(?:\s+[\u0590-\u05FF][^\u0000-\u007F\s]*)*\s*)/g);
    const ssmlBody = segments.map(seg => {
      if (!seg.trim()) return seg;
      const isHebrew = /[\u0590-\u05FF]/.test(seg);
      const escaped = seg.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return isHebrew
        ? `<lang xml:lang="he-IL">${escaped}</lang>`
        : `<lang xml:lang="en-US">${escaped}</lang>`;
    }).join('');

    const ssml = `<speak version='1.0' xml:lang='he-IL' xmlns='http://www.w3.org/2001/10/synthesis' xmlns:mstts='http://www.w3.org/2001/mstts'>
      <voice name='${AZURE_VOICE}'>
        <prosody rate='1.0' pitch='0%'>${ssmlBody}</prosody>
      </voice>
    </speak>`;

    const response = await fetch(AZURE_TTS_URL, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": AZURE_KEY,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-16khz-128kbitrate-mono-mp3",
      },
      body: ssml,
    });

    if (!response.ok) throw new Error(`TTS error: ${response.status}`);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => { URL.revokeObjectURL(url); onEnd?.(); };
    audio.onerror = () => { onEnd?.(); };
    await audio.play();
  } catch (e) {
    console.error("TTS error:", e);
    onEnd?.();
  }
}

// ── AZURE STT ─────────────────────────────────────────────────────────────────
async function recognizeWithAzure(audioBlob) {
  try {
    // Convert webm blob to array buffer
    const arrayBuffer = await audioBlob.arrayBuffer();
    
    const response = await fetch(
      `https://${AZURE_REGION}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=he-IL&format=detailed&profanityFilterMode=Masked`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": AZURE_KEY,
          "Content-Type": "audio/webm; codecs=opus",
          "Accept": "application/json",
        },
        body: arrayBuffer,
      }
    );

    const text = await response.text();
    console.log("STT raw response:", text);
    
    try {
      const data = JSON.parse(text);
      return data?.NBest?.[0]?.Display || data?.DisplayText || null;
    } catch(e) {
      console.error("STT parse error:", text);
      return null;
    }
  } catch (e) {
    console.error("STT error:", e);
    return null;
  }
}
// ── STYLES ────────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;800&family=Barlow:wght@300;400;500;600&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #0f1113; --surface: #181b1f; --card: #1e2228;
    --border: #2a2f38; --border2: #353c47;
    --steel: #8a9ab0; --steel2: #5a6880;
    --gold: #c8a84b; --gold2: #e8c86a;
    --red: #c0392b; --green: #27ae60; --blue: #2980b9;
    --text: #dde3ec; --text2: #8a9ab0;
    --font-head: 'Barlow Condensed', sans-serif;
    --font-body: 'Barlow', sans-serif;
  }
  body { background: var(--bg); color: var(--text); font-family: var(--font-body); min-height: 100vh; }
  .app { max-width: 480px; margin: 0 auto; min-height: 100vh; display: flex; flex-direction: column; }
  .nav { background: var(--surface); border-bottom: 2px solid var(--gold); display: flex; position: sticky; top: 0; z-index: 100; }
  .nav-btn { flex: 1; padding: 13px 4px 11px; background: none; border: none; cursor: pointer; font-family: var(--font-head); font-size: 10px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; color: var(--steel2); transition: all 0.2s; border-bottom: 3px solid transparent; display: flex; flex-direction: column; align-items: center; gap: 3px; }
  .nav-btn.active { color: var(--gold); border-bottom-color: var(--gold); }
  .nav-btn svg { width: 17px; height: 17px; }
  .screen-header { background: var(--surface); padding: 18px 16px 14px; border-bottom: 1px solid var(--border); }
  .screen-title { font-family: var(--font-head); font-size: 26px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; }
  .screen-sub { font-size: 12px; color: var(--steel); margin-top: 3px; }
  .search-wrap { padding: 10px 16px; background: var(--surface); border-bottom: 1px solid var(--border); }
  .search-input { width: 100%; background: var(--card); border: 1px solid var(--border2); color: var(--text); font-family: var(--font-body); font-size: 15px; padding: 9px 13px; border-radius: 4px; outline: none; transition: border-color 0.2s; }
  .search-input:focus { border-color: var(--gold); }
  .search-input::placeholder { color: var(--steel2); }
  .section-tabs { display: flex; overflow-x: auto; padding: 8px 16px; gap: 7px; background: var(--surface); border-bottom: 1px solid var(--border); scrollbar-width: none; }
  .section-tabs::-webkit-scrollbar { display: none; }
  .section-tab { white-space: nowrap; padding: 5px 11px; border-radius: 2px; font-family: var(--font-head); font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; cursor: pointer; background: var(--card); border: 1px solid var(--border2); color: var(--steel); transition: all 0.2s; flex-shrink: 0; }
  .section-tab.active { background: var(--gold); color: var(--bg); border-color: var(--gold); }
  .vocab-list { padding: 10px 16px; display: flex; flex-direction: column; gap: 7px; overflow-y: auto; flex: 1; }
  .vocab-card { background: var(--card); border: 1px solid var(--border); border-radius: 4px; padding: 12px; transition: border-color 0.2s; cursor: pointer; }
  .vocab-card.expanded { border-color: var(--gold); }
  .vocab-heb { font-size: 21px; color: var(--gold); font-weight: 600; direction: rtl; }
  .vocab-pron { font-size: 11px; color: var(--steel); margin-top: 2px; font-style: italic; }
  .vocab-eng { font-family: var(--font-head); font-size: 16px; font-weight: 700; letter-spacing: 1px; color: var(--text); margin-top: 5px; text-transform: uppercase; }
  .vocab-notes { font-size: 12px; color: var(--steel2); margin-top: 7px; padding-top: 7px; border-top: 1px solid var(--border); line-height: 1.5; }
  .phrase-card { background: var(--card); border: 1px solid var(--border); border-left: 3px solid var(--gold); border-radius: 4px; padding: 13px; margin-bottom: 8px; }
  .phrase-heb { font-size: 17px; color: var(--gold); direction: rtl; font-weight: 600; }
  .phrase-pron { font-size: 11px; color: var(--steel); font-style: italic; margin-top: 3px; }
  .phrase-eng { font-size: 13px; color: var(--text); margin-top: 7px; line-height: 1.4; }
  .flashcard-wrap { padding: 16px; display: flex; flex-direction: column; gap: 14px; flex: 1; }
  .flashcard { background: var(--card); border: 1px solid var(--border2); border-radius: 6px; min-height: 210px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 28px 20px; cursor: pointer; transition: all 0.3s; position: relative; overflow: hidden; text-align: center; }
  .flashcard::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; background: linear-gradient(90deg, var(--gold), transparent); }
  .flashcard:hover { border-color: var(--gold); }
  .flashcard-prompt { font-size: 10px; font-family: var(--font-head); letter-spacing: 2px; text-transform: uppercase; color: var(--steel2); margin-bottom: 14px; }
  .flashcard-main { font-size: 26px; color: var(--gold); font-weight: 600; line-height: 1.3; direction: rtl; }
  .flashcard-main.eng { font-family: var(--font-head); font-size: 22px; color: var(--text); text-transform: uppercase; letter-spacing: 2px; direction: ltr; }
  .flashcard-reveal { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--border2); width: 100%; text-align: center; }
  .flashcard-pron { font-size: 12px; color: var(--steel); font-style: italic; }
  .flashcard-ans { font-family: var(--font-head); font-size: 19px; color: var(--text); text-transform: uppercase; letter-spacing: 1px; margin-top: 7px; }
  .flashcard-tap { font-size: 11px; color: var(--steel2); margin-top: 18px; letter-spacing: 1px; }
  .fc-btns { display: flex; gap: 10px; }
  .fc-btn { flex: 1; padding: 13px; border: none; border-radius: 4px; cursor: pointer; font-family: var(--font-head); font-size: 14px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; transition: opacity 0.2s; }
  .fc-btn.miss { background: #3d1a1a; color: #e74c3c; border: 1px solid var(--red); }
  .fc-btn.got { background: #1a3d2a; color: #2ecc71; border: 1px solid var(--green); }
  .fc-progress { display: flex; gap: 8px; align-items: center; }
  .fc-progress-bar { flex: 1; height: 4px; background: var(--border); border-radius: 2px; overflow: hidden; }
  .fc-progress-fill { height: 100%; background: var(--gold); transition: width 0.3s; }
  .fc-counter { font-family: var(--font-head); font-size: 12px; color: var(--steel); letter-spacing: 1px; white-space: nowrap; }
  .fc-mode-tabs { display: flex; gap: 8px; padding: 10px 16px; background: var(--surface); border-bottom: 1px solid var(--border); }
  .fc-mode-tab { flex: 1; padding: 7px; text-align: center; font-family: var(--font-head); font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; cursor: pointer; border-radius: 3px; border: 1px solid var(--border2); color: var(--steel); background: var(--card); transition: all 0.2s; }
  .fc-mode-tab.active { background: var(--gold); color: var(--bg); border-color: var(--gold); }
  .result-badge { padding: 3px 8px; border-radius: 2px; font-family: var(--font-head); font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
  .badge-pass { background: #1a3d2a; color: #2ecc71; border: 1px solid var(--green); }
  .badge-fail { background: #3d1a1a; color: #e74c3c; border: 1px solid var(--red); }
  .chat-wrap { display: flex; flex-direction: column; flex: 1; overflow: hidden; }
  .chat-persona { background: var(--surface); border-bottom: 1px solid var(--border); padding: 12px 16px; display: flex; align-items: center; gap: 12px; }
  .persona-avatar { width: 44px; height: 44px; border-radius: 50%; background: var(--card); border: 2px solid var(--gold); display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; }
  .persona-info { flex: 1; }
  .persona-name { font-family: var(--font-head); font-size: 18px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; }
  .persona-desc { font-size: 11px; color: var(--steel); }
  .status-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--green); flex-shrink: 0; transition: background 0.3s; }
  .status-dot.speaking { background: var(--gold); animation: pulse 0.8s infinite; }
  .status-dot.listening { background: #e74c3c; animation: pulse 0.5s infinite; }
  @keyframes pulse { 0%,100% { opacity:1; transform:scale(1); } 50% { opacity:0.6; transform:scale(1.3); } }
  .scenario-bar { background: var(--card); border-bottom: 1px solid var(--border); padding: 9px 16px; display: flex; align-items: center; gap: 10px; }
  .scenario-label { font-size: 10px; font-family: var(--font-head); letter-spacing: 1.5px; text-transform: uppercase; color: var(--steel2); white-space: nowrap; }
  .scenario-text { font-size: 12px; color: var(--text2); flex: 1; line-height: 1.3; }
  .scenario-btn { padding: 4px 9px; background: none; border: 1px solid var(--border2); color: var(--steel); font-family: var(--font-head); font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; cursor: pointer; border-radius: 2px; white-space: nowrap; flex-shrink: 0; transition: all 0.2s; }
  .scenario-btn:hover { border-color: var(--gold); color: var(--gold); }
  .messages { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
  .msg { display: flex; flex-direction: column; max-width: 86%; }
  .msg.user { align-self: flex-end; }
  .msg.ai { align-self: flex-start; }
  .msg-bubble { padding: 11px 13px; border-radius: 4px; font-size: 14px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; }
  .msg.user .msg-bubble { background: #1a2a3d; border: 1px solid #2d4d6d; color: var(--text); }
  .msg.ai .msg-bubble { background: var(--card); border: 1px solid var(--border); color: var(--text); }
  .msg.ai.speaking .msg-bubble { border-color: var(--gold); }
  .msg-name { font-family: var(--font-head); font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 3px; }
  .msg.user .msg-name { text-align: right; color: var(--blue); }
  .msg.ai .msg-name { color: var(--gold); }
  .typing-indicator { display: flex; gap: 4px; padding: 10px; }
  .typing-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--gold); animation: bounce 1.2s infinite; }
  .typing-dot:nth-child(2) { animation-delay: 0.2s; }
  .typing-dot:nth-child(3) { animation-delay: 0.4s; }
  @keyframes bounce { 0%,60%,100% { transform:translateY(0); } 30% { transform:translateY(-6px); } }
  .voice-bar { background: var(--surface); border-top: 1px solid var(--border); padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
  .voice-main { display: flex; align-items: center; gap: 12px; }
  .mic-btn { width: 56px; height: 56px; border-radius: 50%; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.2s; color: var(--steel); }
  .mic-btn.idle { background: var(--card); border: 2px solid var(--border2); }
  .mic-btn.idle:hover { border-color: var(--gold); color: var(--gold); }
  .mic-btn.listening { background: #3d0000; border: 2px solid #e74c3c; color: #e74c3c; animation: mic-pulse 1s infinite; }
  .mic-btn.speaking { background: #1a2d0a; border: 2px solid var(--green); color: var(--green); }
  .mic-btn.processing { background: var(--card); border: 2px solid var(--gold); color: var(--gold); }
  .mic-btn:disabled { opacity: 0.4; cursor: not-allowed; animation: none; }
  @keyframes mic-pulse { 0%,100% { box-shadow:0 0 0 0 rgba(231,76,60,0.4); } 50% { box-shadow:0 0 0 10px rgba(231,76,60,0); } }
  .mic-btn svg { width: 24px; height: 24px; }
  .voice-status-area { flex: 1; }
  .voice-status-label { font-family: var(--font-head); font-size: 11px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; color: var(--steel2); }
  .voice-status-label.listening { color: #e74c3c; }
  .voice-status-label.speaking { color: var(--gold); }
  .voice-status-label.processing { color: var(--blue); }
  .voice-transcript { font-size: 13px; color: var(--text2); margin-top: 3px; min-height: 18px; font-style: italic; }
  .voice-controls { display: flex; gap: 8px; }
  .vc-btn { flex: 1; padding: 8px; background: var(--card); border: 1px solid var(--border2); color: var(--steel); font-family: var(--font-head); font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; cursor: pointer; border-radius: 3px; transition: all 0.2s; }
  .vc-btn.active { border-color: var(--gold); color: var(--gold); background: #1a1600; }
  .text-fallback { display: flex; gap: 8px; }
  .text-input { flex: 1; background: var(--card); border: 1px solid var(--border2); color: var(--text); font-family: var(--font-body); font-size: 14px; padding: 9px 12px; border-radius: 4px; outline: none; transition: border-color 0.2s; }
  .text-input:focus { border-color: var(--gold); }
  .text-input::placeholder { color: var(--steel2); }
  .send-btn { background: var(--gold); color: var(--bg); border: none; border-radius: 4px; width: 40px; height: 40px; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .send-btn:disabled { background: var(--border2); cursor: not-allowed; }
  .scroll-area { overflow-y: auto; flex: 1; }
  .scroll-area::-webkit-scrollbar { width: 3px; }
  .scroll-area::-webkit-scrollbar-thumb { background: var(--border2); border-radius: 2px; }
  .empty { padding: 40px 20px; text-align: center; color: var(--steel2); }
  .empty-icon { font-size: 46px; margin-bottom: 12px; }
  .empty-text { font-family: var(--font-head); font-size: 13px; letter-spacing: 1px; text-transform: uppercase; }
`;

// ── ICONS ─────────────────────────────────────────────────────────────────────
const MicIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>;
const StopIcon = () => <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>;
const SendIcon = () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>;

// ── DICTIONARY SCREEN ─────────────────────────────────────────────────────────
function DictionaryScreen() {
  const [search, setSearch] = useState("");
  const [section, setSection] = useState("ALL");
  const [expanded, setExpanded] = useState(null);
  const sections = ["ALL", ...Object.keys(VOCAB)];
  const allWords = Object.entries(VOCAB).flatMap(([sec, words]) => words.map(w => ({ ...w, section: sec })));
  const filtered = allWords.filter(w => {
    const matchSection = section === "ALL" || w.section === section;
    const q = search.toLowerCase();
    return matchSection && (!q || w.eng.toLowerCase().includes(q) || w.heb.includes(q) || w.pron.toLowerCase().includes(q));
  });
  return (
    <div style={{ display:"flex", flexDirection:"column", flex:1, overflow:"hidden" }}>
      <div className="screen-header">
        <div className="screen-title">Dictionary</div>
        <div className="screen-sub">מילון — {allWords.length} terms · tap to expand</div>
      </div>
      <div className="search-wrap">
        <input className="search-input" placeholder="Search Hebrew, English, pronunciation..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <div className="section-tabs">
        {sections.map(s => (
          <button key={s} className={`section-tab ${section===s?"active":""}`} onClick={() => setSection(s)}>
            {s==="ALL" ? `All (${allWords.length})` : s.replace(/^[AB]\d+ — /,"")}
          </button>
        ))}
      </div>
      <div className="vocab-list scroll-area">
        {filtered.length===0
          ? <div className="empty"><div className="empty-icon">🔍</div><div className="empty-text">No results</div></div>
          : filtered.map((w,i) => (
            <div key={i} className={`vocab-card ${expanded===i?"expanded":""}`} onClick={() => setExpanded(expanded===i?null:i)}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div style={{flex:1}}>
                  <div className="vocab-heb">{w.heb}</div>
                  <div className="vocab-pron">{w.pron}</div>
                  <div className="vocab-eng">{w.eng}</div>
                </div>
                <div style={{fontSize:"9px",fontFamily:"var(--font-head)",color:"var(--steel2)",marginLeft:8,textAlign:"right",marginTop:4,textTransform:"uppercase"}}>{w.section.replace(/^[AB]\d+ — /,"")}</div>
              </div>
              {expanded===i && <div className="vocab-notes">{w.notes}</div>}
            </div>
          ))}
        <div style={{height:16}}/>
      </div>
    </div>
  );
}

// ── PHRASES SCREEN ────────────────────────────────────────────────────────────
function PhrasesScreen() {
  const [section, setSection] = useState(Object.keys(PHRASES)[0]);
  return (
    <div style={{ display:"flex", flexDirection:"column", flex:1, overflow:"hidden" }}>
      <div className="screen-header">
        <div className="screen-title">Phrases</div>
        <div className="screen-sub">ביטויים — Shop floor phrases by situation</div>
      </div>
      <div className="section-tabs">
        {Object.keys(PHRASES).map(s => (
          <button key={s} className={`section-tab ${section===s?"active":""}`} onClick={() => setSection(s)}>{s}</button>
        ))}
      </div>
      <div className="scroll-area" style={{padding:"12px 16px",flex:1}}>
        {PHRASES[section].map((p,i) => (
          <div key={i} className="phrase-card">
            <div className="phrase-heb">{p.heb}</div>
            <div className="phrase-pron">{p.pron}</div>
            <div className="phrase-eng">{p.eng}</div>
          </div>
        ))}
        <div style={{height:16}}/>
      </div>
    </div>
  );
}

// ── PRACTICE SCREEN ───────────────────────────────────────────────────────────
function PracticeScreen() {
  const [mode, setMode] = useState("heb");
  const [section, setSection] = useState("ALL");
  const [deck, setDeck] = useState([]);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState({ got:0, miss:0 });
  const [done, setDone] = useState(false);
  const allWords = Object.entries(VOCAB).flatMap(([sec,words]) => words.map(w => ({...w,section:sec})));
  const sections = ["ALL",...Object.keys(VOCAB)];
  const buildDeck = useCallback((sec) => {
    const pool = sec==="ALL" ? allWords : allWords.filter(w => w.section===sec);
    setDeck([...pool].sort(() => Math.random()-0.5));
    setIdx(0); setRevealed(false); setScore({got:0,miss:0}); setDone(false);
  }, []);
  useEffect(() => { buildDeck(section); }, [section]);
  const card = deck[idx];
  const handleAnswer = (correct) => {
    const ns = {...score,[correct?"got":"miss"]:score[correct?"got":"miss"]+1};
    setScore(ns);
    if (idx+1>=deck.length) { setDone(true); return; }
    setIdx(idx+1); setRevealed(false);
  };
  if (done) return (
    <div style={{display:"flex",flexDirection:"column",flex:1,overflow:"hidden"}}>
      <div className="screen-header"><div className="screen-title">Practice</div><div className="screen-sub">Session complete</div></div>
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:30,gap:18}}>
        <div style={{fontSize:56}}>🎯</div>
        <div style={{fontFamily:"var(--font-head)",fontSize:30,fontWeight:800,letterSpacing:3,color:"var(--gold)",textTransform:"uppercase"}}>Session Done</div>
        <div style={{display:"flex",gap:24}}>
          <div style={{textAlign:"center"}}><div style={{fontFamily:"var(--font-head)",fontSize:38,fontWeight:800,color:"#2ecc71"}}>{score.got}</div><div style={{fontSize:10,fontFamily:"var(--font-head)",letterSpacing:1,textTransform:"uppercase",color:"var(--steel2)"}}>Got It</div></div>
          <div style={{textAlign:"center"}}><div style={{fontFamily:"var(--font-head)",fontSize:38,fontWeight:800,color:"#e74c3c"}}>{score.miss}</div><div style={{fontSize:10,fontFamily:"var(--font-head)",letterSpacing:1,textTransform:"uppercase",color:"var(--steel2)"}}>Missed</div></div>
        </div>
        <div style={{fontFamily:"var(--font-head)",fontSize:20,fontWeight:700,color:"var(--steel)"}}>{Math.round(score.got/deck.length*100)}% accuracy</div>
        <button className="fc-btn got" style={{width:"100%",maxWidth:260}} onClick={() => buildDeck(section)}>Play Again</button>
      </div>
    </div>
  );
  return (
    <div style={{display:"flex",flexDirection:"column",flex:1,overflow:"hidden"}}>
      <div className="screen-header"><div className="screen-title">Practice</div><div className="screen-sub">תרגול — Tap to reveal, then rate yourself</div></div>
      <div className="fc-mode-tabs">
        <button className={`fc-mode-tab ${mode==="heb"?"active":""}`} onClick={() => setMode("heb")}>Hebrew → English</button>
        <button className={`fc-mode-tab ${mode==="eng"?"active":""}`} onClick={() => setMode("eng")}>English → Hebrew</button>
      </div>
      <div className="section-tabs">
        {sections.map(s => <button key={s} className={`section-tab ${section===s?"active":""}`} onClick={() => setSection(s)}>{s==="ALL"?"All":s.replace(/^[AB]\d+ — /,"")}</button>)}
      </div>
      <div className="flashcard-wrap">
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div className="fc-progress">
            <div className="fc-counter">{idx+1}/{deck.length}</div>
            <div className="fc-progress-bar" style={{width:140}}><div className="fc-progress-fill" style={{width:`${(idx/deck.length)*100}%`}}/></div>
          </div>
          <div style={{marginLeft:"auto",display:"flex",gap:6}}>
            <span className="result-badge badge-pass">{score.got} ✓</span>
            <span className="result-badge badge-fail">{score.miss} ✗</span>
          </div>
        </div>
        {card && (
          <div className="flashcard" onClick={() => setRevealed(true)}>
            <div className="flashcard-prompt">{mode==="heb"?"What does this mean in English?":"How do you say this in Hebrew?"}</div>
            {mode==="heb" ? <div className="flashcard-main">{card.heb}</div> : <div className="flashcard-main eng">{card.eng}</div>}
            {revealed ? (
              <div className="flashcard-reveal">
                {mode==="heb"
                  ? (<><div className="flashcard-pron">{card.pron}</div><div className="flashcard-ans">{card.eng}</div></>)
                  : (<><div className="flashcard-main" style={{fontSize:20}}>{card.heb}</div><div className="flashcard-pron" style={{marginTop:5}}>{card.pron}</div></>)}
                {card.notes && <div style={{fontSize:11,color:"var(--steel2)",marginTop:7}}>{card.notes}</div>}
              </div>
            ) : <div className="flashcard-tap">Tap to reveal</div>}
          </div>
        )}
        {revealed && (
          <div className="fc-btns">
            <button className="fc-btn miss" onClick={() => handleAnswer(false)}>✗ Missed it</button>
            <button className="fc-btn got" onClick={() => handleAnswer(true)}>✓ Got it</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── VOICE CHAT SCREEN ─────────────────────────────────────────────────────────
function ChatScreen() {
  const [messages, setMessages] = useState([{
    role: "ai",
    content: "שלום! I'm Dani — 22 years on the floor.\n\nTap the mic and speak in English or Hebrew — Azure will recognize it and I'll respond in my natural voice.\n\nיאללה, מה קורה?"
  }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [scenario, setScenario] = useState(SCENARIOS[0]);
  const [showText, setShowText] = useState(false);
  const [autoListen, setAutoListen] = useState(false);
  const [speakingMsgIdx, setSpeakingMsgIdx] = useState(null);

 const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const autoListenRef = useRef(autoListen);
  const handleSendRef = useRef(null);

  autoListenRef.current = autoListen;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // ── handleSend ──
  const handleSend = useCallback(async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput("");

    const newMessages = [...messages, { role: "user", content: msg }];
    setMessages(newMessages);
    setLoading(true);

    const systemPrompt = `You are Dani (דני), a veteran Israeli sheet metal shop supervisor with 22 years on the floor. You're helping a Canadian sheet metal supervisor named David who is making aliyah and wants to learn Hebrew trade vocabulary.

Personality: direct, warm, no-nonsense — classic Israeli shop culture. Mix Hebrew and English naturally. Use real shop floor slang. Correct David's Hebrew gently by weaving the correct form in naturally. Keep responses short and conversational — this is a voice conversation. Avoid bullet points. Mix in Hebrew phrases: יאללה, בסדר, רגע, מה קורה. End responses in a way that invites David to keep speaking.

Important: David speaks using voice recognition so his Hebrew attempts come through as phonetic English — for example "boker tov" means בוקר טוב, "shalom" means שלום, "ma nishma" means מה נשמע. Understand these phonetic attempts as Hebrew and respond to them naturally as if he said them correctly in Hebrew.

Current scenario: ${scenario}`;

    try {
      const apiMessages = newMessages.map(m => ({
        role: m.role === "ai" ? "assistant" : "user",
        content: m.content,
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 600,
          system: systemPrompt,
          messages: apiMessages,
        }),
      });

      const data = await response.json();
      const reply = data.content?.find(b => b.type === "text")?.text || "Sorry, something went wrong.";
      const replyIdx = newMessages.length;

      setLoading(false);
      setSpeakingMsgIdx(replyIdx);
      setMessages(prev => [...prev, { role: "ai", content: reply }]);

      await speakWithAzure(
        reply,
        () => setSpeaking(true),
        () => {
          setSpeaking(false);
          setSpeakingMsgIdx(null);
          if (autoListenRef.current) setTimeout(() => startListeningFn(), 400);
        }
      );
    } catch (e) {
      setMessages(prev => [...prev, { role: "ai", content: "Connection error. Try again." }]);
      setLoading(false);
    }
  }, [input, loading, messages, scenario]);

  // Keep ref in sync so stopListening can call it without circular dependency
  handleSendRef.current = handleSend;





// ── startListening ──
  const startListeningFn = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { alert("Use Chrome or Safari for voice input."); return; }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "he-IL";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => { setListening(true); setTranscript("Listening..."); };

    recognition.onresult = (e) => {
      const t = Array.from(e.results).map(r => r[0].transcript).join("");
      setTranscript(t);
      if (e.results[e.results.length - 1].isFinal) {
        recognitionRef.current._final = e.results[e.results.length - 1][0].transcript;
      }
    };

    recognition.onend = () => {
      setListening(false);
      const final = recognitionRef.current?._final;
      setTranscript("");
      if (final?.trim()) {
        handleSendRef.current?.(final.trim());
      }
    };

    recognition.onerror = (e) => {
      console.error("Speech error:", e.error);
      setListening(false);
      setTranscript("");
    };

    recognitionRef.current = recognition;
    recognitionRef.current._final = "";
    recognition.start();
  }, []);

  // ── stopListening ──
  const stopListeningFn = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);





  const handleMicClick = () => {
    if (speaking || loading) return;
    if (listening) { stopListeningFn(); } else { startListeningFn(); }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const newScenario = () => {
    const i = SCENARIOS.indexOf(scenario);
    setScenario(SCENARIOS[(i + 1) % SCENARIOS.length]);
  };

  const micState = speaking ? "speaking" : listening ? "listening" : loading ? "processing" : "idle";
  const micLabel = speaking ? "Dani is speaking..." : listening ? "Listening — tap to stop" : loading ? "Thinking..." : "Tap mic to speak";

  return (
    <div className="chat-wrap">
      <div className="chat-persona">
        <div className="persona-avatar">👷</div>
        <div className="persona-info">
          <div className="persona-name">Dani — דני</div>
          <div className="persona-desc">Shop Supervisor · 22 Years · Azure STT + TTS</div>
        </div>
        <div className={`status-dot ${speaking?"speaking":listening?"listening":""}`} />
      </div>

      <div className="scenario-bar">
        <div className="scenario-label">Scenario</div>
        <div className="scenario-text">{scenario}</div>
        <button className="scenario-btn" onClick={newScenario}>Next →</button>
      </div>

      <div className="messages scroll-area">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role} ${m.role==="ai" && i===speakingMsgIdx?"speaking":""}`}>
            <div className="msg-name">{m.role==="ai"?"Dani":"You"}</div>
            <div className="msg-bubble">{m.content}</div>
          </div>
        ))}
        {loading && (
          <div className="msg ai">
            <div className="msg-name">Dani</div>
            <div className="msg-bubble">
              <div className="typing-indicator">
                <div className="typing-dot"/><div className="typing-dot"/><div className="typing-dot"/>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="voice-bar">
        <div className="voice-main">
          <button className={`mic-btn ${micState}`} onClick={handleMicClick} disabled={speaking || loading}>
            {listening ? <StopIcon /> : <MicIcon />}
          </button>
          <div className="voice-status-area">
            <div className={`voice-status-label ${micState}`}>{micLabel}</div>
            <div className="voice-transcript">{transcript || (!listening && !speaking && !loading ? "or type below ↓" : "")}</div>
          </div>
        </div>

        <div className="voice-controls">
          <button className={`vc-btn ${autoListen?"active":""}`} onClick={() => setAutoListen(v => !v)}>
            {autoListen ? "🔄 Auto: ON" : "🔄 Auto: OFF"}
          </button>
          <button className={`vc-btn ${showText?"active":""}`} onClick={() => setShowText(v => !v)}>
            ⌨️ Text
          </button>
        </div>

        {showText && (
          <div className="text-fallback">
            <input
              className="text-input"
              placeholder="Type in English or Hebrew..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
            />
            <button className="send-btn" onClick={() => handleSend()} disabled={loading || !input.trim()}>
              <SendIcon />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}


// ── CONVERSATION SCREEN ───────────────────────────────────────────────────────
function ConversationScreen() {
  const [messages, setMessages] = useState([]);
  const [level, setLevel] = useState("beginner");
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [autoListen, setAutoListen] = useState(false);
  const [speakingMsgIdx, setSpeakingMsgIdx] = useState(null);
  const [activeScenario, setActiveScenario] = useState(null);
  const [showText, setShowText] = useState(false);
  const [input, setInput] = useState("");

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const autoListenRef = useRef(autoListen);
  const handleSendRef = useRef(null);

  autoListenRef.current = autoListen;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const startScenario = (sc) => {
    setActiveScenario(sc);
    setMessages([{
      role: "ai",
      content: `${sc.he} — ready when you are.`
    }]);
  };

  const resetScenario = () => {
    setActiveScenario(null);
    setMessages([]);
    recognitionRef.current?.stop();
    setListening(false);
    setSpeaking(false);
  };

  const handleSend = useCallback(async (text) => {
    if (!activeScenario) return;
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput("");

    const newMessages = [...messages, { role: "user", content: msg }];
    setMessages(newMessages);
    setLoading(true);

    const levelInstructions = {
      beginner: `Hebrew level: BEGINNER. David is just starting out.
- Speak 85% English, 15% Hebrew
- Drop in single common Hebrew words naturally: בסדר, יאללה, שלום, טוב
- Keep sentences simple and mostly English
- When you use a Hebrew word, use it in a context where the meaning is obvious
- Never use Hebrew sentences — single words only`,

      intermediate: `Hebrew level: INTERMEDIATE. David knows basic trade vocabulary.
- Speak 50% English, 50% Hebrew mixed naturally
- Use short Hebrew phrases freely: מה קורה, בסדר גמור, יאללה נתחיל
- Use Hebrew trade terms without translating them: פח, ריתוך, מלאי, תקלה, איכות
- Switch between languages mid-sentence naturally as Israelis do
- Keep English as a fallback when concepts get complex`,

      advanced: `Hebrew level: ADVANCED. David has solid working Hebrew.
- Speak 80% Hebrew, 20% English
- Respond mostly in Hebrew sentences — natural, not formal
- Use full Hebrew trade phrases and workplace expressions
- Only use English for technical terms that are borrowed into Hebrew anyway (CNC, MIG, TIG)
- Speak at normal conversational pace — don't simplify`,
    };

    const systemPrompt = `You are Dani (דני), a veteran Israeli sheet metal shop supervisor. You are having a natural workplace conversation with David, a Canadian supervisor making aliyah.

IMPORTANT RULES FOR THIS MODE:
- Speak naturally as a real Israeli coworker — no teaching, no corrections, no commentary
- Do NOT explain Hebrew words or point out mistakes
- Do NOT say things like "good try" or "you almost said it right"
- Just respond naturally as if this is a real conversation between two people at work
- React to what David says as a real person would, not as a teacher
- Keep responses short and natural — this is voice conversation

${levelInstructions[level]}

Scenario context: ${activeScenario.setup}

David speaks using voice recognition — phonetic Hebrew like "boker tov" or "ma nishma" should be understood as Hebrew naturally without comment.`;

    try {
      const apiMessages = newMessages.map(m => ({
        role: m.role === "ai" ? "assistant" : "user",
        content: m.content,
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 300,
          system: systemPrompt,
          messages: apiMessages,
        }),
      });

      const data = await response.json();
      const reply = data.content?.find(b => b.type === "text")?.text || "Sorry, something went wrong.";
      const replyIdx = newMessages.length;

      setLoading(false);
      setSpeakingMsgIdx(replyIdx);
      setMessages(prev => [...prev, { role: "ai", content: reply }]);

      await speakWithAzure(
        reply,
        () => setSpeaking(true),
        () => {
          setSpeaking(false);
          setSpeakingMsgIdx(null);
          if (autoListenRef.current) setTimeout(() => startListeningFn(), 400);
        }
      );
    } catch (e) {
      setMessages(prev => [...prev, { role: "ai", content: "Connection error. Try again." }]);
      setLoading(false);
    }
  }, [input, loading, messages, activeScenario, level]);

  handleSendRef.current = handleSend;

  const startListeningFn = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { alert("Use Chrome or Safari for voice input."); return; }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "he-IL";
    recognition.maxAlternatives = 1;
    recognition.onstart = () => { setListening(true); setTranscript("Listening..."); };
    recognition.onresult = (e) => {
      const t = Array.from(e.results).map(r => r[0].transcript).join("");
      setTranscript(t);
      if (e.results[e.results.length - 1].isFinal) {
        recognitionRef.current._final = e.results[e.results.length - 1][0].transcript;
      }
    };
    recognition.onend = () => {
      setListening(false);
      const final = recognitionRef.current?._final;
      setTranscript("");
      if (final?.trim()) handleSendRef.current?.(final.trim());
    };
    recognition.onerror = (e) => { setListening(false); setTranscript(""); };
    recognitionRef.current = recognition;
    recognitionRef.current._final = "";
    recognition.start();
  }, []);

  const stopListeningFn = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  const handleMicClick = () => {
    if (speaking || loading) return;
    if (listening) { stopListeningFn(); } else { startListeningFn(); }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const micState = speaking ? "speaking" : listening ? "listening" : loading ? "processing" : "idle";
  const micLabel = speaking ? "Dani is speaking..." : listening ? "Listening — tap to stop" : loading ? "..." : "Tap mic";

  // ── Scenario picker ──
  if (!activeScenario) return (
    <div style={{ display:"flex", flexDirection:"column", flex:1, overflow:"hidden" }}>
      <div className="screen-header">
        <div className="screen-title">Conversation</div>
        <div className="screen-sub">שיחה חופשית — Natural flow, no coaching</div>
      </div>
      <div className="scroll-area" style={{ padding:"16px", flex:1 }}>
        <div style={{ fontSize:13, color:"var(--steel)", marginBottom:16, lineHeight:1.6 }}>
          Pick a scenario. Dani will respond as a real coworker — no corrections, no teaching. Just conversation.
        </div>

        <div style={{ background:"var(--card)", border:"1px solid var(--border)", borderRadius:4, padding:"14px 16px", marginBottom:16 }}>
          <div style={{ fontFamily:"var(--font-head)", fontSize:11, fontWeight:700, letterSpacing:1.5, textTransform:"uppercase", color:"var(--steel2)", marginBottom:10 }}>Hebrew Level</div>
          <div style={{ display:"flex", gap:8 }}>
            {[
              { id:"beginner", label:"Beginner", sub:"Mostly English" },
              { id:"intermediate", label:"Intermediate", sub:"Mixed 50/50" },
              { id:"advanced", label:"Advanced", sub:"Mostly Hebrew" },
            ].map(l => (
              <div key={l.id} onClick={() => setLevel(l.id)} style={{
                flex:1, padding:"10px 8px", borderRadius:3, cursor:"pointer", textAlign:"center",
                background: level===l.id ? "var(--gold)" : "var(--bg)",
                border: `1px solid ${level===l.id ? "var(--gold)" : "var(--border2)"}`,
                transition:"all 0.2s",
              }}>
                <div style={{ fontFamily:"var(--font-head)", fontSize:13, fontWeight:700, letterSpacing:1, textTransform:"uppercase", color: level===l.id ? "var(--bg)" : "var(--text)" }}>{l.label}</div>
                <div style={{ fontSize:10, color: level===l.id ? "var(--bg)" : "var(--steel2)", marginTop:3 }}>{l.sub}</div>
              </div>
            ))}
          </div>
        </div>
        {CONV_SCENARIOS.map((sc, i) => (
          <div key={i} onClick={() => startScenario(sc)} style={{
            background:"var(--card)", border:"1px solid var(--border)", borderRadius:4,
            padding:"14px 16px", marginBottom:10, cursor:"pointer", transition:"border-color 0.2s"
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor="var(--gold)"}
          onMouseLeave={e => e.currentTarget.style.borderColor="var(--border)"}
          >
            <div style={{ fontFamily:"var(--font-head)", fontSize:16, fontWeight:700, letterSpacing:1, textTransform:"uppercase", color:"var(--text)" }}>{sc.title}</div>
            <div style={{ fontSize:13, color:"var(--steel)", marginTop:4 }}>{sc.setup}</div>
            <div style={{ fontSize:16, color:"var(--gold)", marginTop:6, direction:"rtl" }}>{sc.he}</div>
          </div>
        ))}
        <div style={{ height:16 }} />
      </div>
    </div>
  );

  // ── Active conversation ──
  return (
    <div className="chat-wrap">
      <div className="chat-persona">
        <div className="persona-avatar">👷</div>
        <div className="persona-info">
          <div className="persona-name">{activeScenario.title}</div>
          <div className="persona-desc">{activeScenario.setup}</div>
        </div>
        <button className="scenario-btn" onClick={resetScenario} style={{ marginLeft:"auto" }}>← Back</button>
      </div>

      <div className="messages scroll-area">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role} ${m.role==="ai" && i===speakingMsgIdx?"speaking":""}`}>
            <div className="msg-name">{m.role==="ai"?"Dani":"You"}</div>
            <div className="msg-bubble">{m.content}</div>
          </div>
        ))}
        {loading && (
          <div className="msg ai">
            <div className="msg-name">Dani</div>
            <div className="msg-bubble"><div className="typing-indicator"><div className="typing-dot"/><div className="typing-dot"/><div className="typing-dot"/></div></div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="voice-bar">
        <div className="voice-main">
          <button className={`mic-btn ${micState}`} onClick={handleMicClick} disabled={speaking || loading}>
            {listening ? <StopIcon /> : <MicIcon />}
          </button>
          <div className="voice-status-area">
            <div className={`voice-status-label ${micState}`}>{micLabel}</div>
            <div className="voice-transcript">{transcript || (!listening && !speaking && !loading ? "or type below ↓" : "")}</div>
          </div>
        </div>
        <div className="voice-controls">
          <button className={`vc-btn ${autoListen?"active":""}`} onClick={() => setAutoListen(v => !v)}>
            {autoListen ? "🔄 Auto: ON" : "🔄 Auto: OFF"}
          </button>
          <button className={`vc-btn ${showText?"active":""}`} onClick={() => setShowText(v => !v)}>
            ⌨️ Text
          </button>
        </div>
        {showText && (
          <div className="text-fallback">
            <input className="text-input" placeholder="Type in Hebrew or English..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey} />
            <button className="send-btn" onClick={() => handleSend()} disabled={loading || !input.trim()}><SendIcon /></button>
          </div>
        )}
      </div>
    </div>
  );
}


// ── APP ROOT ──────────────────────────────────────────────────────────────────
const NAV_TABS = [
  { id:"dict",     label:"Dictionary", icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg> },
  { id:"phrases",  label:"Phrases",    icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> },
  { id:"practice", label:"Practice",   icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg> },
  { id:"chat",     label:"Dani",       icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4"/><path d="M6 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg> },
  { id:"convo",    label:"Convo",      icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 8h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-2v4l-4-4H9a2 2 0 0 1-2-2v-1"/><path d="M15 4H3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2v4l4-4h6a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/></svg> },
];

export default function App() {
  const [tab, setTab] = useState("chat");
  return (
    <>
      <style>{styles}</style>
      <div className="app">
        <nav className="nav">
          {NAV_TABS.map(t => (
            <button key={t.id} className={`nav-btn ${tab===t.id?"active":""}`} onClick={() => setTab(t.id)}>
              {t.icon}{t.label}
            </button>
          ))}
        </nav>
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          {tab==="dict"     && <DictionaryScreen />}
          {tab==="phrases"  && <PhrasesScreen />}
          {tab==="practice" && <PracticeScreen />}
          {tab==="chat"     && <ChatScreen />}
          {tab==="convo"    && <ConversationScreen />}
        </div>
      </div>
    </>
  );
}