import { prisma } from '../utils/prisma.js';

export const PLAN_LIMITS = {
  FREE: {
    maxUsers: 1,
    maxUploads: 3,
    maxFileSize: 10 * 1024 * 1024, // 10MB
    maxDashboards: 3,
    maxAiQueries: 5,
    sharingAllowed: false,
    exportAllowed: false,
  },
  PRO: {
    maxUsers: 5,
    maxUploads: Infinity,
    maxFileSize: 50 * 1024 * 1024, // 50MB
    maxDashboards: Infinity,
    maxAiQueries: Infinity,
    sharingAllowed: true,
    exportAllowed: true,
  },
  ENTERPRISE: {
    maxUsers: Infinity,
    maxUploads: Infinity,
    maxFileSize: 500 * 1024 * 1024, // 500MB
    maxDashboards: Infinity,
    maxAiQueries: Infinity,
    sharingAllowed: true,
    exportAllowed: true,
  },
};

export async function checkUploadLimit(req, res, next) {
  try {
    const org = req.org;
    const plan = PLAN_LIMITS[org.plan];

    const currentUploadsCount = await prisma.dataFile.count({
      where: { orgId: org.id },
    });

    if (currentUploadsCount >= plan.maxUploads) {
      return res.status(403).json({
        error: `Upload limit reached. FREE plan only allows up to ${plan.maxUploads} files. Please upgrade.`,
        code: 'LIMIT_EXCEEDED',
      });
    }
    next();
  } catch (error) {
    console.error('Check upload limit error:', error);
    res.status(500).json({ error: 'Failed to verify upload limits' });
  }
}

export async function checkDashboardLimit(req, res, next) {
  try {
    const org = req.org;
    const plan = PLAN_LIMITS[org.plan];

    const currentDashboardsCount = await prisma.dashboard.count({
      where: { orgId: org.id },
    });

    if (currentDashboardsCount >= plan.maxDashboards) {
      return res.status(403).json({
        error: `Dashboard limit reached. FREE plan only allows up to ${plan.maxDashboards} dashboards. Please upgrade.`,
        code: 'LIMIT_EXCEEDED',
      });
    }
    next();
  } catch (error) {
    console.error('Check dashboard limit error:', error);
    res.status(500).json({ error: 'Failed to verify dashboard limits' });
  }
}

export async function checkUserLimit(req, res, next) {
  try {
    const org = req.org;
    const plan = PLAN_LIMITS[org.plan];

    const currentUsersCount = await prisma.user.count({
      where: { orgId: org.id },
    });

    const pendingInvitesCount = await prisma.invitation.count({
      where: { orgId: org.id, accepted: false, expiresAt: { gt: new Date() } },
    });

    if (currentUsersCount + pendingInvitesCount >= plan.maxUsers) {
      return res.status(403).json({
        error: `Team member limit reached. Your current plan allows up to ${plan.maxUsers} users. Please upgrade.`,
        code: 'LIMIT_EXCEEDED',
      });
    }
    next();
  } catch (error) {
    console.error('Check user limit error:', error);
    res.status(500).json({ error: 'Failed to verify user limits' });
  }
}

export async function checkAiLimit(req, res, next) {
  try {
    const org = req.org;
    const plan = PLAN_LIMITS[org.plan];

    if (plan.maxAiQueries === Infinity) {
      return next();
    }

    // Reset counter if a month has passed
    const now = new Date();
    const isNewMonth = now.getTime() - org.aiQueriesResetAt.getTime() > 30 * 24 * 60 * 60 * 1000;

    let resetAt = org.aiQueriesResetAt;
    let queryCount = org.aiQueriesThisMonth;

    if (isNewMonth) {
      resetAt = now;
      queryCount = 0;
      await prisma.organization.update({
        where: { id: org.id },
        data: { aiQueriesThisMonth: 0, aiQueriesResetAt: now },
      });
    }

    if (queryCount >= plan.maxAiQueries) {
      return res.status(403).json({
        error: `AI query limit reached. FREE plan only allows up to ${plan.maxAiQueries} queries/month. Please upgrade to PRO.`,
        code: 'LIMIT_EXCEEDED',
      });
    }

    req.currentAiQueries = queryCount;
    req.aiQueriesResetAt = resetAt;
    next();
  } catch (error) {
    console.error('Check AI limit error:', error);
    res.status(500).json({ error: 'Failed to verify AI limits' });
  }
}

export function checkSharingLimit(req, res, next) {
  const org = req.org;
  const plan = PLAN_LIMITS[org.plan];

  if (!plan.sharingAllowed) {
    return res.status(403).json({
      error: 'Public dashboard sharing is not allowed on your current plan. Please upgrade.',
      code: 'LIMIT_EXCEEDED',
    });
  }
  next();
}

export function checkExportLimit(req, res, next) {
  const org = req.org;
  const plan = PLAN_LIMITS[org.plan];

  if (!plan.exportAllowed) {
    return res.status(403).json({
      error: 'PDF and PNG downloads are not allowed on your current plan. Please upgrade.',
      code: 'LIMIT_EXCEEDED',
    });
  }
  next();
}
