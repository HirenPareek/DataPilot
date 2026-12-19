import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import Anthropic from '@anthropic-ai/sdk';
import { prisma } from '../utils/prisma.js';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY || '' });

// Read top N rows from a file
function readTopRows(file, n = 20) {
  const ext = path.extname(file.originalName).toLowerCase();
  let rows = [];

  if (!fs.existsSync(file.filePath)) return [];

  if (ext === '.csv') {
    const content = fs.readFileSync(file.filePath, 'utf8');
    const parsed = Papa.parse(content, { header: true, skipEmptyLines: true, dynamicTyping: true });
    rows = parsed.data.slice(0, n);
  } else if (ext === '.xlsx' || ext === '.xls') {
    const workbook = XLSX.readFile(file.filePath);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    rows = XLSX.utils.sheet_to_json(sheet).slice(0, n);
  }

  return rows;
}

function buildDataContext(file, rows) {
  const columnList = (file.columns || []).join(', ');
  const sampleJson = JSON.stringify(rows.slice(0, 5), null, 2);
  return `Dataset: "${file.name}"\nTotal rows: ${file.rowCount}\nColumns: ${columnList}\n\nSample data (first 5 rows):\n${sampleJson}`;
}

export async function generateInsights(req, res) {
  try {
    const { fileId, dashboardId } = req.body;

    if (!fileId) {
      return res.status(400).json({ error: 'fileId is required' });
    }

    // Check file belongs to org
    const file = await prisma.dataFile.findFirst({
      where: { id: fileId, orgId: req.org.id },
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Return cached insights if available
    const cached = await prisma.cachedInsight.findUnique({ where: { fileId } });
    if (cached) {
      return res.json({ insights: cached.insights, cached: true });
    }

    // Check AI query limit (do not cache mock insights or charge quota when API key is missing)
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'AI insights are unavailable because ANTHROPIC_API_KEY is not configured.',
        code: 'AI_UNAVAILABLE',
      });
    }

    // Real Claude API call
    const rows = readTopRows(file, 20);
    const context = buildDataContext(file, rows);

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 2048,
      messages: [
        {
          role: 'user',
          content: `You are a senior data analyst. Analyze the following dataset and return exactly 8 business insights in valid JSON only.

${context}

Return a JSON array with exactly 8 objects. Each object must have:
- "title": string (short, max 8 words)
- "description": string (1-2 sentences, actionable)  
- "type": "positive" | "warning" | "neutral"
- "metric": string (column name or KPI this relates to, e.g. "Revenue", "Discount %")

Return ONLY the JSON array, no other text or markdown.`,
        },
      ],
    });

    let insights;
    try {
      const raw = message.content[0].text.trim();
      // Strip markdown code blocks if present
      const cleaned = raw.replace(/^```json?\n?/, '').replace(/\n?```$/, '');
      insights = JSON.parse(cleaned);
    } catch {
      return res.status(500).json({ error: 'Claude returned malformed JSON. Please try again.' });
    }

    // Cache the insights atomically (avoid P2002 race on concurrent requests)
    await prisma.cachedInsight.upsert({
      where: { fileId },
      update: { insights },
      create: { fileId, insights },
    });

    // Increment AI query counter
    await prisma.organization.update({
      where: { id: req.org.id },
      data: { aiQueriesThisMonth: { increment: 1 } },
    });

    // Save to dashboard saved insights if dashboardId provided
    if (dashboardId) {
      await prisma.savedInsight.deleteMany({ where: { dashboardId } });
      await prisma.savedInsight.createMany({
        data: insights.map((ins) => ({
          dashboardId,
          title: ins.title,
          description: ins.description,
          type: ins.type,
          metric: ins.metric || null,
        })),
      });
    }

    res.json({ insights, cached: false });
  } catch (error) {
    console.error('Generate insights error:', error);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
}

export async function chatWithData(req, res) {
  try {
    const { dashboardId, question } = req.body;

    if (!dashboardId || !question) {
      return res.status(400).json({ error: 'dashboardId and question are required' });
    }

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: dashboardId, orgId: req.org.id },
      include: { dataFile: true },
    });

    if (!dashboard) {
      return res.status(404).json({ error: 'Dashboard not found' });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'AI chat is unavailable because ANTHROPIC_API_KEY is not configured.',
        code: 'AI_UNAVAILABLE',
      });
    }

    // Save user message only when AI is available
    await prisma.chatMessage.create({
      data: { dashboardId, role: 'user', content: question },
    });

    const rows = readTopRows(dashboard.dataFile, 20);
    const context = buildDataContext(dashboard.dataFile, rows);

    // Include the latest 6 messages in chronological order
    const recentHistory = await prisma.chatMessage.findMany({
      where: { dashboardId },
      orderBy: { createdAt: 'desc' },
      take: 6,
    });
    const history = recentHistory.reverse();

    const messages = history.map((m) => ({ role: m.role, content: m.content }));

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 1024,
      system: `You are a data analyst assistant. Answer questions accurately using this dataset context:\n\n${context}`,
      messages,
    });

    const answer = response.content[0].text;

    // Save assistant message
    await prisma.chatMessage.create({
      data: { dashboardId, role: 'assistant', content: answer },
    });

    await prisma.organization.update({
      where: { id: req.org.id },
      data: { aiQueriesThisMonth: { increment: 1 } },
    });

    res.json({ answer });
  } catch (error) {
    console.error('Chat with data error:', error);
    res.status(500).json({ error: 'Failed to process chat request' });
  }
}

export async function getChatHistory(req, res) {
  try {
    const { dashboardId } = req.params;

    const dashboard = await prisma.dashboard.findFirst({
      where: { id: dashboardId, orgId: req.org.id },
    });

    if (!dashboard) {
      return res.status(404).json({ error: 'Dashboard not found' });
    }

    const messages = await prisma.chatMessage.findMany({
      where: { dashboardId },
      orderBy: { createdAt: 'asc' },
    });

    res.json(messages);
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({ error: 'Failed to retrieve chat history' });
  }
}
