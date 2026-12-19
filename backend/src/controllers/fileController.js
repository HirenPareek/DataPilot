import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { prisma } from '../utils/prisma.js';
import { PLAN_LIMITS } from '../middleware/planLimits.js';

export const UPLOAD_DIR = path.resolve('uploads');

// Safe DataFile fields exposed to authenticated org users (never includes disk filePath)
export const SAFE_DATA_FILE_SELECT = {
  id: true,
  name: true,
  originalName: true,
  mimeType: true,
  fileSize: true,
  rowCount: true,
  columnCount: true,
  columns: true,
  uploadedById: true,
  orgId: true,
  createdAt: true,
  updatedAt: true,
};

// Minimal DataFile fields exposed on unauthenticated public shared links
export const PUBLIC_DATA_FILE_SELECT = {
  id: true,
  name: true,
  rowCount: true,
  columnCount: true,
  columns: true,
};

export function sanitizeDataFile(file) {
  if (!file) return null;
  const { filePath, ...safe } = file;
  return safe;
}

// Prevent path traversal by ensuring resolved file path remains inside UPLOAD_DIR
function resolveSafeFilePath(storedPath) {
  const resolved = path.resolve(storedPath);
  const baseWithSep = UPLOAD_DIR.endsWith(path.sep) ? UPLOAD_DIR : UPLOAD_DIR + path.sep;
  if (resolved !== UPLOAD_DIR && !resolved.startsWith(baseWithSep)) {
    return null;
  }
  return resolved;
}

// Verify file headers (magic bytes) to ensure authenticity
function validateFileSignature(filePath, originalName) {
  const fd = fs.openSync(filePath, 'r');
  const buffer = Buffer.alloc(8);
  let bytesRead = 0;
  try {
    bytesRead = fs.readSync(fd, buffer, 0, 8, 0);
  } finally {
    fs.closeSync(fd);
  }

  const ext = path.extname(originalName).toLowerCase();

  // ZIP/XLSX magic bytes: 50 4B 03 04
  const isZip =
    bytesRead >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04;
  // XLS magic bytes: D0 CF 11 E0 A1 B1 1A E1
  const isOle =
    bytesRead >= 8 &&
    buffer[0] === 0xd0 &&
    buffer[1] === 0xcf &&
    buffer[2] === 0x11 &&
    buffer[3] === 0xe0;

  if (ext === '.xlsx' && !isZip) return false;
  if (ext === '.xls' && !isOle) return false;

  if (ext === '.csv') {
    for (let i = 0; i < Math.min(bytesRead, 4); i++) {
      if (buffer[i] === 0) return false;
    }
  }

  return true;
}

function parseRowsFromFile(safePath, originalName, { dynamicTyping = true, limit = null } = {}) {
  const ext = path.extname(originalName).toLowerCase();
  let rows = [];

  if (ext === '.csv') {
    const content = fs.readFileSync(safePath, 'utf8');
    const parsed = Papa.parse(content, { header: true, skipEmptyLines: true, dynamicTyping });
    rows = parsed.data;
  } else if (ext === '.xlsx' || ext === '.xls') {
    const workbook = XLSX.readFile(safePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    rows = XLSX.utils.sheet_to_json(sheet);
  }

  return limit ? rows.slice(0, limit) : rows;
}

export async function uploadFile(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const org = req.org;
    const plan = PLAN_LIMITS[org.plan] || PLAN_LIMITS.FREE;

    // Defense-in-depth size check (Multer also enforces per-plan limit before disk write)
    if (req.file.size > plan.maxFileSize) {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(403).json({
        error: `File size exceeds the limit for your plan (${plan.maxFileSize / (1024 * 1024)}MB). Please upgrade.`,
        code: 'LIMIT_EXCEEDED',
      });
    }

    const safePath = resolveSafeFilePath(req.file.path);
    if (!safePath || !validateFileSignature(safePath, req.file.originalname)) {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({ error: 'File content mismatch. Please upload a valid CSV, XLS, or XLSX file.' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    let rowCount = 0;
    let columnCount = 0;
    let columns = [];

    if (ext === '.csv') {
      const content = fs.readFileSync(safePath, 'utf8');
      const parsed = Papa.parse(content, { header: true, skipEmptyLines: true });
      columns = parsed.meta.fields || [];
      rowCount = parsed.data.length;
      columnCount = columns.length;
    } else if (ext === '.xlsx' || ext === '.xls') {
      const workbook = XLSX.readFile(safePath);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(sheet);
      rowCount = jsonData.length;
      // Collect union of all column keys across rows so sparse columns in row 0 are preserved
      const colSet = new Set();
      jsonData.forEach((row) => {
        Object.keys(row).forEach((k) => colSet.add(k));
      });
      columns = Array.from(colSet);
      columnCount = columns.length;
    } else {
      if (fs.existsSync(safePath)) {
        fs.unlinkSync(safePath);
      }
      return res.status(400).json({ error: 'Unsupported file type' });
    }

    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const displayName = (rawName || req.file.originalname).slice(0, 200);

    const dataFile = await prisma.dataFile.create({
      data: {
        name: displayName,
        originalName: req.file.originalname.slice(0, 255),
        filePath: safePath,
        mimeType: req.file.mimetype,
        fileSize: req.file.size,
        rowCount,
        columnCount,
        columns,
        uploadedById: req.user.id,
        orgId: org.id,
      },
      select: SAFE_DATA_FILE_SELECT,
    });

    await prisma.notification.create({
      data: {
        userId: req.user.id,
        orgId: org.id,
        type: 'FILE_UPLOAD',
        title: 'File Uploaded Successfully',
        message: `Dataset "${dataFile.name}" with ${rowCount} rows was processed.`,
        metadata: { fileId: dataFile.id },
      },
    });

    res.status(201).json(dataFile);
  } catch (error) {
    console.error('Upload controller error:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Failed to process and upload file' });
  }
}

export async function getFiles(req, res) {
  try {
    const files = await prisma.dataFile.findMany({
      where: { orgId: req.org.id },
      select: {
        ...SAFE_DATA_FILE_SELECT,
        _count: {
          select: { dashboards: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const mapped = files.map((file) => ({
      ...file,
      dashboardsCount: file._count.dashboards,
    }));

    res.json(mapped);
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({ error: 'Failed to retrieve data sources' });
  }
}

export async function deleteFile(req, res) {
  try {
    const { id } = req.params;

    const file = await prisma.dataFile.findFirst({
      where: { id, orgId: req.org.id },
      include: { dashboards: true },
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (file.dashboards.length > 0) {
      return res.status(400).json({
        error: `Cannot delete this file. It is linked to ${file.dashboards.length} dashboard(s). Delete the dashboard(s) first.`,
        dashboards: file.dashboards.map((d) => ({ id: d.id, name: d.name })),
      });
    }

    const safePath = resolveSafeFilePath(file.filePath);
    if (safePath && fs.existsSync(safePath)) {
      fs.unlinkSync(safePath);
    }

    await prisma.dataFile.delete({ where: { id } });

    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({ error: 'Failed to delete file' });
  }
}

export async function previewFile(req, res) {
  try {
    const { id } = req.params;

    const file = await prisma.dataFile.findFirst({
      where: { id, orgId: req.org.id },
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    const safePath = resolveSafeFilePath(file.filePath);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    const rows = parseRowsFromFile(safePath, file.originalName, { dynamicTyping: false, limit: 10 });

    res.json({
      id: file.id,
      name: file.name,
      columns: file.columns,
      rowCount: file.rowCount,
      columnCount: file.columnCount,
      previewRows: rows,
    });
  } catch (error) {
    console.error('Preview file error:', error);
    res.status(500).json({ error: 'Failed to preview file contents' });
  }
}

export async function getFileData(req, res) {
  try {
    const { id } = req.params;

    const file = await prisma.dataFile.findFirst({
      where: { id, orgId: req.org.id },
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    const safePath = resolveSafeFilePath(file.filePath);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ error: 'File not found on disk' });
    }

    const rows = parseRowsFromFile(safePath, file.originalName, { dynamicTyping: true });

    res.json({
      id: file.id,
      name: file.name,
      columns: file.columns,
      rowCount: file.rowCount,
      columnCount: file.columnCount,
      rows,
    });
  } catch (error) {
    console.error('Get file data error:', error);
    res.status(500).json({ error: 'Failed to parse file data' });
  }
}

export async function getSharedFileData(req, res) {
  try {
    const { shareToken } = req.params;

    const dashboard = await prisma.dashboard.findUnique({
      where: { shareToken },
      include: { dataFile: true },
    });

    if (!dashboard || !dashboard.isShared) {
      return res.status(404).json({ error: 'Shared dashboard not found or sharing disabled' });
    }

    if (dashboard.shareExpiry && dashboard.shareExpiry < new Date()) {
      return res.status(410).json({ error: 'This shared link has expired' });
    }

    const file = dashboard.dataFile;
    const safePath = file ? resolveSafeFilePath(file.filePath) : null;
    if (!file || !safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ error: 'Dataset file not found on disk' });
    }

    const rows = parseRowsFromFile(safePath, file.originalName, { dynamicTyping: true });

    res.json({
      id: file.id,
      name: file.name,
      columns: file.columns,
      rowCount: file.rowCount,
      columnCount: file.columnCount,
      rows,
    });
  } catch (error) {
    console.error('Shared file data error:', error);
    res.status(500).json({ error: 'Failed to load shared dataset' });
  }
}
