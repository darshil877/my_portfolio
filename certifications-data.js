/* ==========================================================================
   CERTIFICATIONS & CREDENTIALS DATA (certifications-data.js)
   ==========================================================================
   This is the ONLY file you need to edit to add, remove, or reorder your
   certificates and badges. The website builds the whole section, counts,
   and lightbox viewer automatically from this list.

   WHERE TO PUT YOUR FILES:
   - Certificate preview images -> assets/certificates/
   - Certificate PDF downloads  -> assets/certificates/
   - Badge images               -> assets/badges/
   - Badge PDF downloads        -> assets/badges/
   (Use clean lowercase filenames with hyphens, e.g. my-course.webp)

   HOW TO ADD AN ITEM:
   1. Copy the template block below.
   2. Paste it inside the CERTIFICATIONS_DATA array (mind the commas!).
   3. Fill in the fields. Leave pdf, verify, or date as "" if you don't
      have one — empty fields are hidden automatically on the page.

   HOW TO REMOVE AN ITEM:
   - Delete its { ... }, block from the array and save.

   HOW TO REORDER ITEMS:
   - Move a { ... }, block up or down. The order in this file is the
     exact order shown on the page (and in the lightbox Next/Prev flow).

   FIELD GUIDE:
   - type:   "certificate" or "badge"
   - title:  Course, hackathon, or badge name
   - issuer: Organization that issued it
   - date:   Month Year (e.g. "Dec 2026") or Year ("2026") or "" if unknown
   - image:  Path to preview image (WebP/PNG/JPG)
   - pdf:    Path to downloadable PDF, or "" if none
   - verify: Verification URL (https://...), or "" if none
   - shape:  For badges: "square", "circle", or "wide".
             (For certificates you can leave it as "" or omit it.)

   HOW TO CONTROL HOW MANY SHOW ON THE MAIN PAGE:
   - MAIN_CERTIFICATE_LIMIT sets how many certificates show on the main page.
     If you add more than that, a "View More Certificates" button appears automatically.
   - MAIN_BADGE_LIMIT sets how many badges show on the main page.
     If you add more than that, a "View More Badges" button appears automatically.
   - The counts at the top of the section always show your TOTAL, including hidden ones.

   COPY-PASTE TEMPLATE:
   {
     type: "certificate", // or "badge"
     title: "Course or Badge Title",
     issuer: "Issuing Organization",
     date: "Dec 2026", // or ""
     image: "./assets/certificates/example.webp",
     pdf: "./assets/certificates/example.pdf", // or ""
     verify: "https://example.com/verify/123", // or ""
     shape: "" // badges only: "square", "circle", or "wide"
   },
   ========================================================================== */

// How many certificates / badges show on the main page before "View More" appears
window.MAIN_CERTIFICATE_LIMIT = 3;
window.MAIN_BADGE_LIMIT = 6;

window.CERTIFICATIONS_DATA = [
  // ---- Certificates (3 columns desktop, 2 tablet, 1 mobile) ----
  {
    type: "certificate",
    title: "AI for All: From Basics to GenAI Practice",
    issuer: "NVIDIA",
    date: "Dec 2026",
    image: "./assets/certificates/nvidia-ai-for-all.webp",
    pdf: "./assets/certificates/nvidia-ai-for-all.pdf",
    verify: "",
    shape: ""
  },
  {
    type: "certificate",
    title: "AI Agents: Cognitive Upgrade and Business Efficiency",
    issuer: "AWS Training & Certification",
    date: "Dec 2026",
    image: "./assets/certificates/aws-ai-agents.webp",
    pdf: "./assets/certificates/aws-ai-agents.pdf",
    verify: "",
    shape: ""
  },
  {
    type: "certificate",
    title: "Deloitte-Cyber Job Simulation",
    issuer: "Deloitte",
    date: "2026",
    image: "./assets/certificates/deloitte-cyber-job-simulation.webp",
    pdf: "",
    verify: "",
    shape: ""
  },
  {
    type: "certificate",
    title: "Omnikon National Hackathon 2026 (Participation)",
    issuer: "Omnikon via Unstop",
    date: "2026",
    image: "./assets/certificates/omnikon-hackathon-2026.webp",
    pdf: "",
    verify: "",
    shape: ""
  },

  // ---- Badges (centered wrapping row, keeping each badge's natural shape) ----
  {
    type: "badge",
    title: "Claude Code in Action",
    issuer: "Claude Academy",
    date: "Dec 2026",
    image: "./assets/badges/claude-code-in-action.webp",
    pdf: "./assets/badges/claude-code-in-action.pdf",
    verify: "https://academy.claude.com/verify/f8fdaf56d432ada42b5ccceb5ccd920c",
    shape: "wide"
  },
  {
    type: "badge",
    title: "Getting Started with Generative AI",
    issuer: "IBM SkillsBuild",
    date: "Dec 2026",
    image: "./assets/badges/ibm-getting-started-genai.webp",
    pdf: "./assets/badges/ibm-getting-started-genai.pdf",
    verify: "https://www.credly.com/go/a3VR3iWB",
    shape: "square"
  },
  {
    type: "badge",
    title: "Ethical Considerations for Generative AI",
    issuer: "IBM SkillsBuild",
    date: "",
    image: "./assets/badges/ibm-ethical-considerations-genai.webp",
    pdf: "",
    verify: "",
    shape: "square"
  },
  {
    type: "badge",
    title: "Foundations in Generative AI",
    issuer: "IBM SkillsBuild",
    date: "",
    image: "./assets/badges/ibm-foundations-genai.webp",
    pdf: "",
    verify: "",
    shape: "square"
  },
  {
    type: "badge",
    title: "Introduction to Large Language Models",
    issuer: "IBM SkillsBuild",
    date: "",
    image: "./assets/badges/ibm-intro-llms.webp",
    pdf: "",
    verify: "",
    shape: "square"
  },
  {
    type: "badge",
    title: "Generative AI Basics",
    issuer: "Salesforce Trailhead",
    date: "",
    image: "./assets/badges/salesforce-genai-basics.webp",
    pdf: "",
    verify: "",
    shape: "circle"
  }
];
