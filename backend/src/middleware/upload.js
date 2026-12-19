import multer from 'multer';
import path from 'path';
import fs from 'fs';

const uploadDir = path.resolve('uploads');

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const allowedExts = ['.csv', '.xlsx', '.xls'];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = allowedExts.includes(ext) ? ext : '';
    cb(null, file.fieldname + '-' + uniqueSuffix + safeExt);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExts.includes(ext)) {
    return cb(new Error('Only .csv, .xls, and .xlsx files are supported!'), false);
  }
  cb(null, true);
};

export function createUpload(maxFileSize) {
  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: maxFileSize,
      files: 1,
    },
  });
}
