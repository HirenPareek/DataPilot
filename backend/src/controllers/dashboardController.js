import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../utils/prisma.js';
import { SAFE_DATA_FILE_SELECT, PUBLIC_DATA_FILE_SELECT } from './fileController.js';

export const createDashboardSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name must be at most 120 characters'),
  fileId: z.string().uuid('Invalid file ID'),
  config: z.record(z.unknown()).optional().default({}),
});

export const updateDashboardSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').max(120, 'Name must be at most 120 characters').optional(),
  config: z.record(z.unknown()).optional(),
});

export const shareDashboardSchema = z.object({
  isShared: z.boolean(),
  expiryDays: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((val) => {
      if (val === undefined || val === null || val === '') return null;
      const num = typeof val === 'number' ? val : Number(val);
      return Number.isInteger(num) && num >= 1 && num <= 365 ? num : NaN;
    })
    .refine((val) => val === null || !Number.isNaN(val), {
      message: 'expiryDays must be an integer between 1 and 365, or null',
    }),
});

export async function createDashboard(req, res) {
  try {
    const { name, fileId, config } = req.validated;

    const file = await prisma.dataFile.findFirst({
      where: { id: fileId, orgId: req.org.id },
      select: { id: true },
    });

    if (!file) {
      return res.status(404).json({ error: 'Data source file not found' });
    }

    const dashboard = await prisma.dashboard.create({
      data: {
        name,
        fileId,
        orgId: req.org.id,
        createdById: req.user.id,
        config: config || {},
      },
      include: {
        dataFile: { select: SAFE_DATA_FILE_SELECT },
      },
    });

    res.status(201).json(dashboard);
  } catch (error) {
    console.error('Create dashboard error:', error);
    res.status(500).json({ error: 'Failed to create dashboard' });
  }
}

export async function getDashboards(req, res) {
  try {
    const dashboards = await prisma.dashboard.findMany({
      where: { orgId: req.org.id },
      include: {
        dataFile: {
          select: { name: true, rowCount: true, columnCount: true },
        },
        createdBy: {
          select: { name: true, email: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(dashboards);
  } catch (error) {
    console.error('Get dashboards error:', error);
    res.status(500).json({ error: 'Failed to retrieve dashboards' });
  }
}

export async function getDashboardById(req, res) {
  try {
    const { id } = req.params;

    const dashboard = await prisma.dashboard.findFirst({
      where: { id, orgId: req.org.id },
      include: {
        dataFile: { select: SAFE_DATA_FILE_SELECT },
        createdBy: {
          select: { name: true },
        },
      },
    });

    if (!dashboard) {
      return res.status(404).json({ error: 'Dashboard not found' });
    }

    await prisma.dashboard.update({
      where: { id },
      data: { lastViewedAt: new Date() },
    });

    res.json(dashboard);
  } catch (error) {
    console.error('Get dashboard by id error:', error);
    res.status(500).json({ error: 'Failed to retrieve dashboard details' });
  }
}

export async function updateDashboard(req, res) {
  try {
    const { id } = req.params;
    const { name, config } = req.validated;

    const dashboard = await prisma.dashboard.findFirst({
      where: { id, orgId: req.org.id },
    });

    if (!dashboard) {
      return res.status(404).json({ error: 'Dashboard not found' });
    }

    const updated = await prisma.dashboard.update({
      where: { id },
      data: {
        name: name !== undefined ? name : dashboard.name,
        config: config !== undefined ? config : dashboard.config,
      },
      include: {
        dataFile: { select: SAFE_DATA_FILE_SELECT },
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Update dashboard error:', error);
    res.status(500).json({ error: 'Failed to update dashboard' });
  }
}

export async function deleteDashboard(req, res) {
  try {
    const { id } = req.params;

    const dashboard = await prisma.dashboard.findFirst({
      where: { id, orgId: req.org.id },
    });

    if (!dashboard) {
      return res.status(404).json({ error: 'Dashboard not found' });
    }

    await prisma.dashboard.delete({ where: { id } });

    res.json({ message: 'Dashboard deleted successfully' });
  } catch (error) {
    console.error('Delete dashboard error:', error);
    res.status(500).json({ error: 'Failed to delete dashboard' });
  }
}

export async function duplicateDashboard(req, res) {
  try {
    const { id } = req.params;

    const original = await prisma.dashboard.findFirst({
      where: { id, orgId: req.org.id },
    });

    if (!original) {
      return res.status(404).json({ error: 'Dashboard not found' });
    }

    const duplicated = await prisma.dashboard.create({
      data: {
        name: `${original.name} (Copy)`,
        fileId: original.fileId,
        orgId: original.orgId,
        createdById: req.user.id,
        config: original.config || {},
      },
      include: {
        dataFile: { select: SAFE_DATA_FILE_SELECT },
      },
    });

    res.status(201).json(duplicated);
  } catch (error) {
    console.error('Duplicate dashboard error:', error);
    res.status(500).json({ error: 'Failed to duplicate dashboard' });
  }
}

export async function toggleShareDashboard(req, res) {
  try {
    const { id } = req.params;
    const { isShared, expiryDays } = req.validated;

    const dashboard = await prisma.dashboard.findFirst({
      where: { id, orgId: req.org.id },
    });

    if (!dashboard) {
      return res.status(404).json({ error: 'Dashboard not found' });
    }

    let shareToken = dashboard.shareToken;
    let shareExpiry = dashboard.shareExpiry;

    if (isShared) {
      if (!shareToken) {
        shareToken = uuidv4();
      }
      if (expiryDays) {
        shareExpiry = new Date();
        shareExpiry.setDate(shareExpiry.getDate() + expiryDays);
      } else {
        shareExpiry = null;
      }
    } else {
      shareToken = null;
      shareExpiry = null;
    }

    const updated = await prisma.dashboard.update({
      where: { id },
      data: {
        isShared,
        shareToken,
        shareExpiry,
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Toggle share error:', error);
    res.status(500).json({ error: 'Failed to update sharing settings' });
  }
}

export async function getSharedDashboard(req, res) {
  try {
    const { shareToken } = req.params;

    const dashboard = await prisma.dashboard.findUnique({
      where: { shareToken },
      select: {
        id: true,
        name: true,
        fileId: true,
        config: true,
        isShared: true,
        shareExpiry: true,
        createdAt: true,
        updatedAt: true,
        dataFile: { select: PUBLIC_DATA_FILE_SELECT },
        organization: {
          select: { name: true },
        },
      },
    });

    if (!dashboard || !dashboard.isShared) {
      return res.status(404).json({ error: 'Shared dashboard not found or sharing has been disabled' });
    }

    if (dashboard.shareExpiry && dashboard.shareExpiry < new Date()) {
      return res.status(410).json({ error: 'This shared dashboard link has expired' });
    }

    res.json(dashboard);
  } catch (error) {
    console.error('Get shared dashboard error:', error);
    res.status(500).json({ error: 'Failed to retrieve shared dashboard' });
  }
}
