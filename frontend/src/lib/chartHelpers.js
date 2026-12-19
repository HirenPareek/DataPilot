// Smart helper to auto-detect columns and aggregate data for visualizations

export function detectColumns(columns = [], sampleRow = {}) {
  const detect = (regexes) => {
    const matched = columns.find((col) => {
      const lower = col.toLowerCase().replace(/[^a-z0-9]/g, '');
      return regexes.some((rx) => lower.match(rx));
    });
    return matched || null;
  };

  return {
    date: detect([/date/, /time/, /created/, /day/, /month/, /year/, /ordered/]),
    category: detect([/category/, /type/, /dept/, /department/, /genre/, /group/]),
    region: detect([/region/, /country/, /state/, /city/, /location/, /territory/]),
    channel: detect([/channel/, /source/, /medium/, /platform/, /saleschannel/]),
    revenue: detect([/revenue/, /sales/, /amount/, /turnover/, /total/, /price/]),
    profit: detect([/profit/, /margin/, /gain/, /earnings/]),
    units: detect([/unit/, /qty/, /quantity/, /count/, /volume/, /ordercount/]),
    salesperson: detect([/salesperson/, /rep/, /agent/, /seller/, /employee/, /name/, /salesrep/]),
    satisfaction: detect([/satisfaction/, /rating/, /score/, /feedback/, /csat/]),
    discount: detect([/discount/, /promo/, /markdown/, /pct/, /percent/]),
    marketingSpend: detect([/spend/, /cost/, /marketing/, /ads/, /adspend/, /advertising/]),
    processingTime: detect([/processing/, /duration/, /days/, /ship/, /leadtime/, /delay/]),
  };
}

// Convert cell to number safely
const num = (val) => {
  if (val === undefined || val === null) return 0;
  if (typeof val === 'number') return val;
  const cleaned = String(val).replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

// Calculate summary stats
export function calculateKPIs(rows = [], mapping = {}) {
  let totalRevenue = 0;
  let totalProfit = 0;
  let unitsSold = 0;
  let totalDiscount = 0;
  let discountCount = 0;
  let totalSatisfaction = 0;
  let satisfactionCount = 0;

  rows.forEach((row) => {
    if (mapping.revenue) totalRevenue += num(row[mapping.revenue]);
    if (mapping.profit) totalProfit += num(row[mapping.profit]);
    if (mapping.units) unitsSold += num(row[mapping.units]);
    
    if (mapping.discount) {
      totalDiscount += num(row[mapping.discount]);
      discountCount++;
    }
    
    if (mapping.satisfaction) {
      const score = num(row[mapping.satisfaction]);
      if (score > 0) {
        totalSatisfaction += score;
        satisfactionCount++;
      }
    }
  });

  const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
  const avgDiscount = discountCount > 0 ? totalDiscount / discountCount : 0;
  const avgSatisfaction = satisfactionCount > 0 ? totalSatisfaction / satisfactionCount : 0;

  return {
    totalRevenue,
    totalProfit,
    unitsSold,
    profitMargin,
    avgDiscount,
    avgSatisfaction,
  };
}

// Aggregators for Charts
export function getOverviewData(rows = [], mapping = {}) {
  // 1. Revenue by Category
  const categoryMap = {};
  // 2. Revenue by Region
  const regionMap = {};
  // 3. Revenue by Channel (Donut)
  const channelMap = {};
  // 4. Trend data
  const trendMap = {};

  rows.forEach((row, idx) => {
    const rev = num(row[mapping.revenue]);
    const prof = num(row[mapping.profit]);

    // Category
    if (mapping.category) {
      const cat = String(row[mapping.category] || 'Unknown');
      categoryMap[cat] = (categoryMap[cat] || 0) + rev;
    }

    // Region
    if (mapping.region) {
      const reg = String(row[mapping.region] || 'Unknown');
      regionMap[reg] = (regionMap[reg] || 0) + rev;
    }

    // Channel
    if (mapping.channel) {
      const chan = String(row[mapping.channel] || 'Unknown');
      channelMap[chan] = (channelMap[chan] || 0) + rev;
    }

    // Trend
    const timeKey = mapping.date ? String(row[mapping.date] || idx) : `Row ${idx + 1}`;
    trendMap[timeKey] = (trendMap[timeKey] || 0) + rev;
  });

  const categoryData = Object.entries(categoryMap).map(([name, value]) => ({ name, value }));
  const regionData = Object.entries(regionMap).map(([name, value]) => ({ name, value }));
  const channelData = Object.entries(channelMap).map(([name, value]) => ({ name, value }));
  
  // Clean trend data: take last 30 entries if too large
  let trendData = Object.entries(trendMap).map(([name, value]) => ({ name, value }));
  if (trendData.length > 30) {
    trendData = trendData.slice(-30);
  }

  return {
    categoryData,
    regionData,
    channelData,
    trendData,
  };
}

export function getSalesData(rows = [], mapping = {}) {
  const repMap = {};
  const categoryUnits = {};
  let topRegionName = 'N/A';
  let topRegionRev = 0;
  const regionRevs = {};

  rows.forEach((row) => {
    const rev = num(row[mapping.revenue]);
    const prof = num(row[mapping.profit]);
    const u = num(row[mapping.units]);
    const sat = num(row[mapping.satisfaction]);

    // Leaderboard
    if (mapping.salesperson) {
      const rep = String(row[mapping.salesperson] || 'Unknown');
      if (!repMap[rep]) {
        repMap[rep] = { name: rep, revenue: 0, profit: 0, units: 0, totalSat: 0, satCount: 0 };
      }
      repMap[rep].revenue += rev;
      repMap[rep].profit += prof;
      repMap[rep].units += u;
      if (sat > 0) {
        repMap[rep].totalSat += sat;
        repMap[rep].satCount++;
      }
    }

    // Top Performing Region
    if (mapping.region) {
      const reg = String(row[mapping.region] || 'Unknown');
      regionRevs[reg] = (regionRevs[reg] || 0) + rev;
      if (regionRevs[reg] > topRegionRev) {
        topRegionRev = regionRevs[reg];
        topRegionName = reg;
      }
    }

    // Category Units
    if (mapping.category) {
      const cat = String(row[mapping.category] || 'Unknown');
      categoryUnits[cat] = (categoryUnits[cat] || 0) + u;
    }
  });

  const leaderboard = Object.values(repMap).map((rep) => ({
    ...rep,
    satisfaction: rep.satCount > 0 ? parseFloat((rep.totalSat / rep.satCount).toFixed(1)) : null,
  })).sort((a, b) => b.revenue - a.revenue);

  const categoryUnitsData = Object.entries(categoryUnits).map(([name, value]) => ({ name, value }));

  return {
    leaderboard,
    topRegion: topRegionName,
    categoryUnitsData,
  };
}

export function getMarketingData(rows = [], mapping = {}) {
  // Scatter Marketing Spend vs Revenue
  const scatterSpendRev = rows.map((row) => ({
    spend: num(row[mapping.marketingSpend]),
    revenue: num(row[mapping.revenue]),
  })).filter(d => d.spend > 0);

  // Line Discount Impact
  const discountImpact = rows.map((row) => ({
    discount: num(row[mapping.discount]),
    revenue: num(row[mapping.revenue]),
  })).sort((a, b) => a.discount - b.discount);

  // ROI by Channel
  const channelROI = {};
  rows.forEach((row) => {
    if (mapping.channel) {
      const chan = String(row[mapping.channel] || 'Unknown');
      const rev = num(row[mapping.revenue]);
      const spend = num(row[mapping.marketingSpend]);
      if (!channelROI[chan]) {
        channelROI[chan] = { revenue: 0, spend: 0 };
      }
      channelROI[chan].revenue += rev;
      channelROI[chan].spend += spend;
    }
  });

  const roiData = Object.entries(channelROI).map(([name, val]) => ({
    name,
    revenue: val.revenue,
    spend: val.spend,
    roi: val.spend > 0 ? parseFloat((val.revenue / val.spend).toFixed(2)) : 0,
  }));

  // Discount by Category
  const catDiscount = {};
  rows.forEach((row) => {
    if (mapping.category) {
      const cat = String(row[mapping.category] || 'Unknown');
      const disc = num(row[mapping.discount]);
      if (!catDiscount[cat]) {
        catDiscount[cat] = { total: 0, count: 0 };
      }
      catDiscount[cat].total += disc;
      catDiscount[cat].count++;
    }
  });

  const catDiscountData = Object.entries(catDiscount).map(([name, val]) => ({
    name,
    value: val.count > 0 ? parseFloat((val.total / val.count).toFixed(2)) : 0,
  }));

  return {
    scatterSpendRev,
    discountImpact,
    roiData,
    catDiscountData,
  };
}

export function getCustomerData(rows = [], mapping = {}) {
  // 1. Avg Satisfaction by Category
  const catSat = {};
  rows.forEach((row) => {
    if (mapping.category) {
      const cat = String(row[mapping.category] || 'Unknown');
      const sat = num(row[mapping.satisfaction]);
      if (sat > 0) {
        if (!catSat[cat]) {
          catSat[cat] = { total: 0, count: 0 };
        }
        catSat[cat].total += sat;
        catSat[cat].count++;
      }
    }
  });
  const catSatData = Object.entries(catSat).map(([name, val]) => ({
    name,
    value: val.count > 0 ? parseFloat((val.total / val.count).toFixed(2)) : 0,
  }));

  // 2. Satisfaction Distribution (Histogram)
  const satDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  rows.forEach((row) => {
    if (mapping.satisfaction) {
      const sat = Math.round(num(row[mapping.satisfaction]));
      if (sat >= 1 && sat <= 5) {
        satDistribution[sat]++;
      }
    }
  });
  const satDistData = Object.entries(satDistribution).map(([score, count]) => ({
    name: `${score} Star`,
    count,
  }));

  // 3. Processing time cards by channel
  const channelTimes = {};
  rows.forEach((row) => {
    if (mapping.channel) {
      const chan = String(row[mapping.channel] || 'Unknown');
      const days = num(row[mapping.processingTime]);
      if (days > 0) {
        if (!channelTimes[chan]) {
          channelTimes[chan] = [];
        }
        channelTimes[chan].push(days);
      }
    }
  });
  const channelTimeCards = Object.entries(channelTimes).map(([name, list]) => {
    const sum = list.reduce((a, b) => a + b, 0);
    const avg = parseFloat((sum / list.length).toFixed(1));
    const sorted = [...list].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    return { name, avg, min, max };
  });

  // 4. Satisfaction vs Revenue Scatter
  const satVsRev = rows.map((row) => ({
    satisfaction: num(row[mapping.satisfaction]),
    revenue: num(row[mapping.revenue]),
  })).filter(d => d.satisfaction > 0);

  return {
    catSatData,
    satDistData,
    channelTimeCards,
    satVsRev,
  };
}
