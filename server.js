
import express from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import dotenv from 'dotenv';
import { readFileSync } from 'node:fs';

dotenv.config();
const app = express();
const PORT = 5000;

// Load prompt and output schema
const PROMPT = readFileSync('./skill.md', 'utf8');
const SCHEMA = JSON.parse(
    readFileSync('./outputParser.json', 'utf8')
);

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
console.log('Using Gemini model:', MODEL);
const MAX_BYTES = 4 * 1024 * 1024;

// Configure file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES }
});

// Convert uploaded file for Gemini
async function toPart(file) {
  const ext = file.originalname.split('.').pop().toLowerCase();
  const buffer = file.buffer;

  if (ext === 'pdf') {
    return {
      inlineData: {
        mimeType: 'application/pdf',
        data: buffer.toString('base64')
      }
    };
  }

  let text;

  if (ext === 'docx') {
    text = (await mammoth.extractRawText({ buffer })).value;
  } else if (ext === 'txt' || ext === 'md') {
    text = buffer.toString('utf8');
  } else {
    return null;
  }

  return text.trim() ? { text } : null;
}

// PRD inspection API
app.post('/api/inspect', upload.single('data'), async (req, res) => {
  try {
    const key = process.env.GEMINI_API_KEY;

    if (!key) {
      return res.status(500).json({
        error: 'GEMINI_API_KEY is not set on the server.'
      });
    }

    const file = req.file;

    if (!file) {
      return res.status(400).json({
        error: 'No file was uploaded.'
      });
    }

    const part = await toPart(file);

    if (!part) {
      return res.status(400).json({
        error: 'Use a PDF, DOCX, TXT or MD file containing text.'
      });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: PROMPT }]
          },
          contents: [{
            role: 'user',
            parts: [
              { text: `Inspect this document. File name: ${file.originalname}` },
              part
            ]
          }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: SCHEMA
          }
        })
      }
    );

    if (!response.ok) {
      console.error(response.status, await response.text());

      if (response.status === 429) {
        return res.status(429).json({
          error: 'Gemini free limit reached. Try again later.'
        });
      }

      if (response.status === 503) {
        return res.status(503).json({
          error: 'Gemini is busy. Try again in a minute.'
        });
      }

      return res.status(502).json({
        error: `Gemini request failed (status ${response.status}).`
      });
    }

    const result = await response.json();
    const candidate = result.candidates?.[0];

    if (candidate?.finishReason !== 'STOP') {
      return res.status(502).json({
        error: 'Gemini did not finish the report.'
      });
    }

    const text = candidate.content.parts
      .filter(p => !p.thought)
      .map(p => p.text ?? '')
      .join('');

    const report = JSON.parse(text);

    report.total_requirements = report.requirement_inspection.length;
    report.total_defects =
      report.defect_log.length + report.document_level_issues.length;

    return res.json(report);

  } catch (error) {
    console.error(error);

    return res.status(502).json({
      error: 'Could not get a valid report from Gemini. Try again.'
    });
  }
});

// Handle upload errors
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(
      error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    ).json({
      error: error.code === 'LIMIT_FILE_SIZE'
        ? 'File is too large. The limit is 4 MB.'
        : error.message
    });
  }

  console.error(error);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Express server running at http://localhost:${PORT}`);
});
