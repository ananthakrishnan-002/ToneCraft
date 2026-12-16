# ToneCraft — AI Wardrobe Studio, Color Analysis & Virtual Try-On

Full-stack personal styling and digital wardrobe platform combining **12-season color analysis**, **capsule travel planning**, and **diffusion-based virtual try-on** powered by **CatVTON**.

## Features
- **Seasonal Color Analysis:** Interactive drag-and-zoom oval face alignment (`FaceOvalCropper`), undertone and contrast profiling across Spring, Summer, Autumn, and Winter palettes, and curated swatch guidance.
- **AI Virtual Try-On Studio:** Portrait upload or live webcam capture, white-background studio framing (`SmartImageFitter`), CatVTON diffusion synthesis, Before/After comparison slider, and SSIM / LPIPS metrics.
- **Virtual Closet & Gender Tracks:** Dedicated Menswear and Womenswear wardrobe filtering, synergy analytics, and Style Timeline logs.
- **Capsule Trip Planner:** Seasonal packing checklists with palette anchors and a persistent **Daily Outfit Itinerary** scheduler.

## Tech Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, HTML5 Canvas
- **Backend:** Python 3.10+, FastAPI, SQLAlchemy, SQLite, Pydantic, JWT Auth
- **AI & Vision:** CatVTON Diffusion (Gradio Client GPU Bridge), SSIM & LPIPS Metrics

## Quick Start
1. **Backend (FastAPI):** `cd backend && python -m venv venv && .\venv\Scripts\activate && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8000`
2. **Frontend (React + Vite):** `cd frontend && npm install && npm run dev`

## Acknowledgments
- Virtual try-on synthesis powered by [CatVTON](https://github.com/Zheng-Chong/CatVTON).
