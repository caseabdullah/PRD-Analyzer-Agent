# PRD Inspector UI

React (Vite) frontend for the n8n PRD inspection workflow.

## Run

1. `npm install`
2. Copy `.env.example` to `.env` and set `VITE_WEBHOOK_URL` to your n8n **Production** webhook URL.
3. `npm run dev`

## n8n changes

1. Replace **On form submission** with a **Webhook** node:
   - HTTP Method: POST
   - Path: `prd-inspect`
   - Respond: "Using 'Respond to Webhook' Node"
   - Options -> Allowed Origins (CORS): `http://localhost:5173` (or `*` while testing)
2. Keep Convert a file, Extract from File and AI Agent. The uploaded file arrives in the binary field `data`.
3. After the AI Agent add **Respond to Webhook**:
   - Respond With: First Incoming Item
4. Remove (or leave unconnected) Code in JavaScript, Convert to File and Form. React builds the colored Excel file itself.
5. Activate the workflow and use the Production URL (not the Test URL).
