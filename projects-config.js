/* ==========================================================================
   PROJECTS DATA FILE (projects-config.js)
   ==========================================================================
   This is the ONLY file you need to edit to add, remove, reorder, or
   categorize your projects. Both the main page grid, the "All Projects"
   portal, and the project lightbox read directly from this list.

   HOW TO CHOOSE THE TOP 3 (MOBILE) AND TOP 6 (DESKTOP):
   - The order in this file is the order shown on the website.
   - On phones (under 768px), only the FIRST 3 projects are shown.
   - On tablets & desktops (768px and wider), the FIRST 6 projects are shown.
   - To change which projects appear on top, just move their { ... }, block
     to the top of the list.

   HOW TO SET CATEGORIES (for the "All Projects" filter pills):
   - Each project can belong to one or more categories:
     "AI & ML" | "Full-Stack" | "Client Sites" | "Hackathons"
   - Example: categories: ["AI & ML", "Full-Stack"]
   - Counts on the filter pills update automatically. Any category with
     0 projects is hidden automatically.

   HOW TO ADD A NEW PROJECT:
   1. Copy the template block at the bottom of this file.
   2. Paste it inside PROJECTS_CONFIG (mind the commas!).
   3. Fill in title, tagline, tech, categories, image, videoSrc, liveUrl.
   4. Optional: add codeUrl (GitHub link). Leave it as "" to hide the
      "Code" button. Leave videoSrc as "" if there is no demo video yet
      (the photo will be shown instead).

   COPY-PASTE TEMPLATE:
   {
     id: "my-new-project",
     title: "My New Project",
     tagline: "One or two short sentences about what it does.",
     tech: ["HTML", "CSS", "JavaScript"],
     categories: ["Full-Stack"], // choose from: "AI & ML", "Full-Stack", "Client Sites", "Hackathons"
     image: "./showcase_photo/my_project.png",
     videoSrc: "./showcase_video/my_project.mp4", // or ""
     liveUrl: "https://example.com", // or ""
     codeUrl: "" // optional GitHub repo URL, or ""
   },
   ========================================================================== */

export const PROJECTS_CONFIG = [
    {
        id: "unique-id-1",
        title: "NeuroLearn",
        tagline: "The future of learning is here: NeuroLearn, which detects the students having Dyslexia.",
        tech: ["HTML", "Node.js", "MediaPipe"],
        categories: ["AI & ML", "Full-Stack", "Hackathons"],
        image: "./showcase_photo/neurolearn.png",
        videoSrc: "./showcase_video/neurolearn.mp4",
        liveUrl: "https://neurolearn-eye-tracking-reading-app.webcraftstudio.workers.dev/",
        codeUrl: ""
    },
    {
        id: "unique-id-2",
        title: "EquiFlow",
        tagline: "Tracking the flow of money between the farmers and the lenders in a transparent way.",
        tech: ["HTML", "CSS", "JS"],
        categories: ["Full-Stack", "Hackathons"],
        image: "./showcase_photo/equiflow.png",
        videoSrc: "./showcase_video/equiflow.mp4",
        liveUrl: "https://microloan-repayment-platform.webcraftstudio.workers.dev/",
        codeUrl: ""
    },
    {
        id: "unique-id-3",
        title: "Webcraft Finance",
        tagline: "A modern financial platform for seamless transactions and management.",
        tech: ["HTML", "CSS", "JS"],
        categories: ["Full-Stack", "Client Sites"],
        image: "./showcase_photo/financial_helper.png",
        videoSrc: "./showcase_video/financial_helper.mp4",
        liveUrl: "https://darshil877.github.io/financial_helper/",
        codeUrl: ""
    },
    {
        id: "unique-id-4",
        title: "Crème & Co.",
        tagline: "Where Every Byte tells a Story: A Cinematic Journey into the Art of Coffee.",
        tech: ["React.js", "Node.js", "Three.js"],
        categories: ["Client Sites"],
        image: "./showcase_photo/cafe.png",
        videoSrc: "./showcase_video/cafe.mp4",
        liveUrl: "https://darshil877.github.io/cafe_demo/",
        codeUrl: ""
    },
    {
        id: "unique-id-5",
        title: "LHC Iron GYM",
        tagline: "A training sanctuary built for those who refuse average.",
        tech: ["React.js", "Node.js", "Three.js"],
        categories: ["Client Sites"],
        image: "./showcase_photo/lhc_gym.png",
        videoSrc: "./showcase_video/lhc_gym.mp4",
        liveUrl: "https://lhc-iron-gym.netlify.app/",
        codeUrl: ""
    },
    {
        id: "unique-id-6",
        title: "AURUM-interior",
        tagline: "A modern interior design website that showcases the latest trends and styles in home decor.",
        tech: ["HTML", "CSS", "JS"],
        categories: ["Client Sites"],
        image: "./showcase_photo/interior_design.png",
        videoSrc: "./showcase_video/interior_design.mp4",
        liveUrl: "https://darshil877.github.io/interior_design/",
        codeUrl: ""
    },
    {
        id: "unique-id-7",
        title: "MediCare+",
        tagline: "Advanced Healthcare Platform: Your Health, Reimagined Digitally.",
        tech: ["React.js", "Node.js", "Three.js"],
        categories: ["Client Sites"],
        image: "./showcase_photo/clinic_web.png",
        videoSrc: "./showcase_video/clinic_demo.mp4",
        liveUrl: "https://darshil877.github.io/clinic_demo/",
        codeUrl: ""
    },
    {
        id: "unique-id-8",
        title: "Community_hero",
        tagline: "Every neighbourhood deserves to be seen. Every problem deserves to be solved.",
        tech: ["HTML", "CSS", "Vanilla JS", "Leaflet", "Gemini AI", "Supabase"],
        categories: ["AI & ML", "Full-Stack", "Hackathons"],
        image: "./showcase_photo/community_hero.png",
        videoSrc: "./showcase_video/community_hero.mp4",
        liveUrl: "https://darshil877.github.io/community_hero/index.html",
        codeUrl: ""
    },
    {
        id: "unique-id-9",
        title: "💪 Fitness Tracker Pro",
        tagline: "Your Ultimate Fitness Companion: Track, Analyze, and Achieve Your Health Goals with Precision.",
        tech: ["React.js", "Node.js", "Three.js"],
        categories: ["Full-Stack", "Client Sites"],
        image: "./showcase_photo/fitness_tracker.png",
        videoSrc: "./showcase_video/fitness_tracker.mp4",
        liveUrl: "https://darshil877.github.io/fitnesstrackerpro.com/",
        codeUrl: ""
    },
    {
        id: "unique-id-10",
        title: "SARK GYM",
        tagline: "No Limits Just Results: Elevate Your Fitness Journey with SARK GYM.",
        tech: ["React.js", "Node.js", "Three.js"],
        categories: ["Client Sites"],
        image: "./showcase_photo/sark_gym_2.png",
        videoSrc: "./showcase_video/sark_gym_2.mp4",
        liveUrl: "https://darshil877.github.io/gym_demo_shark.5/",
        codeUrl: ""
    }
];
