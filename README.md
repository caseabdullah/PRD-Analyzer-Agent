# 🤖 AI Agent: PRD Analyzer – Automated Requirements Inspection & Defect Detection.
### AI-powered requirements inspection and quality assessment

PRD Analyzer analyzes Product Requirements Documents (PRDs), finds requirement defects, rates each requirement, and generates an inspection report. Built with **React, n8n, and Google Gemini**.

## 📸 n8n - Connections

<img width="818" height="322" alt="Screenshot 2026-12-06 200650" src="https://github.com/user-attachments/assets/f6284056-d6cd-4b69-9b34-3cb2d2d8e394" />


## ✨ Features

- **PRD upload:** send a document to an n8n workflow for automated processing.
- **AI inspection:** each requirement is rated on Completeness, Clarity, Unambiguity, Consistency, Testability, Feasibility, and Correctness.
- **Defect detection:** flags missing info, vague or ambiguous wording, conflicts, untestable or infeasible requirements, and logical errors.
- **Self-check and retry:** the output is validated (valid JSON, all attributes rated, defects tied to the document, specific suggestions). If it fails, the agent retries with feedback, up to 3 times.
- **Inspection table:** per-requirement ratings, defects, and improvement suggestions.
- **Overall quality score:** 0–10 score, summary, major weaknesses, and recommendations.
- **Excel report:** download the full inspection as `.xlsx`.

## 🏗️ Architecture

```text
React Frontend → n8n Webhook → Extract Document → AI Agent (Gemini)
      ▲                                              │
      │                                  Structured Output Parser
      │                                              │
      │                              Self-check ──fail──► retry (max 3)
      │                                              │ pass
      └──────────── JSON results ◄───────────────────┘
      │
  Display table / Download Excel
```

## 🛠️ Tech Stack

React.js · JavaScript · CSS · n8n · Google Gemini · Webhooks · Excel (.xlsx)

## 🚀 Getting Started

**Prerequisites:** Node.js, an n8n instance, and a Google Gemini API key set up in n8n.

1. Build the n8n workflow yourself. The workflow file is not published, to prevent API misuse, so use the screenshot below as a guide:


   - Add a **Webhook** node (POST) to receive the uploaded PRD.
   - Add an **Extract From File** node to get the document text.
   - Add an **AI Agent** node with a **Google Gemini** chat model (use your own API key) and a **Structured Output Parser** (schema in `n8n/parser-schema.json`).
   - Add a **self-check** step that validates the output and loops back to the agent on failure (max 3 retries).
   - Add a **Respond to Webhook** node that returns the JSON.
   - Activate the workflow and copy the production webhook URL.

2. Set up the frontend:

```bash
git clone https://github.com/YOUR_USERNAME/PRD-Analyzer.git
cd PRD-Analyzer
npm install
```

3. Create a `.env` file:

```env
VITE_N8N_WEBHOOK_URL=https://your-n8n-instance/webhook/your-path
```

4. Run it:

```bash
npm run dev
```

Keep API keys inside n8n, never in frontend code.

## 📁 Project Structure

```text
PRD-Analyzer/
├── n8n/        # workflow + parser JSON schema
├── docs/       # screenshots
├── src/        # React app
└── README.md
```

## ⚠️ Limitations

AI results should be reviewed by a human. Very large or scanned documents may not process well.

## 🗺️ Roadmap

- [ ] SRS and Vision document support
- [ ] More file formats (PDF, DOCX)
- [ ] Defect severity levels
- [ ] Export to PDF

## 👨‍💻 Author

**Abdullah**, Software Engineering Student | MERN Stack Developer
https://github.com/caseabdullah
## 🌐 Portfolio
https://caseabdullah.github.io/Abdullah-Portfolio/

"Detect defects early, refine requirements, and build better software."

⭐ Star the repo if you find it useful!
