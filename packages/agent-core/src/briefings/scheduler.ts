import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq } from 'drizzle-orm';
import { createLogger } from '@gtm/shared';
import { generateBriefing, type BriefingType } from './generator.js';

const logger = createLogger('briefing-scheduler');

/**
 * Check if it's time to generate any briefings for a tenant
 * and generate them if so.
 */
export async function checkAndGenerateBriefings(tenantId: string): Promise<void> {
  const db = getDb();

  const [settings] = await db
    .select()
    .from(schema.briefingSettings)
    .where(eq(schema.briefingSettings.tenantId, tenantId))
    .limit(1);

  if (!settings) {
    // No settings configured, generate morning briefing by default
    return;
  }

  const now = new Date();
  const tz = settings.timezone ?? 'America/New_York';
  const localTime = getLocalTime(now, tz);
  const currentHour = localTime.hours;
  const currentMinute = localTime.minutes;
  const currentDay = localTime.dayOfWeek;

  const briefingsToGenerate: BriefingType[] = [];

  // Check morning briefing
  if (settings.morningEnabled) {
    const [targetHour, targetMinute] = parseTime(settings.morningTime);
    if (isTimeMatch(currentHour, currentMinute, targetHour, targetMinute)) {
      briefingsToGenerate.push('morning');
    }
  }

  // Check evening briefing
  if (settings.eveningEnabled) {
    const [targetHour, targetMinute] = parseTime(settings.eveningTime);
    if (isTimeMatch(currentHour, currentMinute, targetHour, targetMinute)) {
      briefingsToGenerate.push('evening');
    }
  }

  // Check weekly briefing
  if (settings.weeklyEnabled && currentDay === settings.weeklyDay) {
    const [targetHour, targetMinute] = parseTime(settings.weeklyTime);
    if (isTimeMatch(currentHour, currentMinute, targetHour, targetMinute)) {
      briefingsToGenerate.push('weekly');
    }
  }

  for (const type of briefingsToGenerate) {
    try {
      await generateBriefing(tenantId, type);
      logger.info({ tenantId, type }, 'Scheduled briefing generated');
    } catch (error) {
      logger.error({ tenantId, type, error }, 'Failed to generate scheduled briefing');
    }
  }
}

function parseTime(timeStr: string): [number, number] {
  const [h, m] = timeStr.split(':').map(Number);
  return [h ?? 8, m ?? 0];
}

function isTimeMatch(
  currentHour: number,
  currentMinute: number,
  targetHour: number,
  targetMinute: number,
): boolean {
  // Match within a 15-minute window so the scheduler doesn't need to be exact
  const currentTotal = currentHour * 60 + currentMinute;
  const targetTotal = targetHour * 60 + targetMinute;
  return Math.abs(currentTotal - targetTotal) <= 15;
}

function getLocalTime(date: Date, timezone: string): {
  hours: number;
  minutes: number;
  dayOfWeek: number;
} {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const hours = parseInt(parts.find((p) => p.type === 'hour')?.value ?? '0', 10);
    const minutes = parseInt(parts.find((p) => p.type === 'minute')?.value ?? '0', 10);

    const dayFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
    });
    const dayStr = dayFormatter.format(date);
    const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const dayOfWeek = dayMap[dayStr] ?? 0;

    return { hours, minutes, dayOfWeek };
  } catch {
    return { hours: date.getUTCHours(), minutes: date.getUTCMinutes(), dayOfWeek: date.getUTCDay() };
  }
}
