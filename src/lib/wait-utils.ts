// Wait scheduling. Times computed in Africa/Lagos (UTC+1, no DST).

export type WaitConfig =
  | { kind: "duration"; minutes: number }
  | { kind: "time_of_day"; hour: number; minute: number }
  | { kind: "days_at_time"; days: number; hour: number; minute: number }
  | { kind: "weekday_at_time"; weekday: number; hour: number; minute: number }; // 0=Sun..6=Sat

const TZ_OFFSET_MIN = 60; // Africa/Lagos

export function normalizeWait(data: any): WaitConfig {
  if (!data) return { kind: "duration", minutes: 60 };
  if (data.kind) return data as WaitConfig;
  // legacy: { minutes }
  if (typeof data.minutes === "number") return { kind: "duration", minutes: data.minutes };
  return { kind: "duration", minutes: 60 };
}

export function computeResumeAt(cfg: WaitConfig, from: Date = new Date()): Date {
  if (cfg.kind === "duration") {
    return new Date(from.getTime() + Math.max(1, cfg.minutes) * 60_000);
  }
  // shift to Lagos local for date math
  const lagos = new Date(from.getTime() + TZ_OFFSET_MIN * 60_000);
  const target = new Date(lagos);
  target.setUTCHours(cfg.hour, cfg.minute, 0, 0);

  if (cfg.kind === "time_of_day") {
    if (target <= lagos) target.setUTCDate(target.getUTCDate() + 1);
  } else if (cfg.kind === "days_at_time") {
    target.setUTCDate(target.getUTCDate() + Math.max(0, cfg.days));
    if (target <= lagos) target.setUTCDate(target.getUTCDate() + 1);
  } else if (cfg.kind === "weekday_at_time") {
    let diff = (cfg.weekday - target.getUTCDay() + 7) % 7;
    if (diff === 0 && target <= lagos) diff = 7;
    target.setUTCDate(target.getUTCDate() + diff);
  }
  // shift back to UTC
  return new Date(target.getTime() - TZ_OFFSET_MIN * 60_000);
}

export function describeWait(cfg: WaitConfig): string {
  const hm = (h: number, m: number) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  switch (cfg.kind) {
    case "duration": {
      const min = cfg.minutes;
      if (min < 60) return `Wait ${min} min`;
      if (min < 1440) return `Wait ${Math.round(min / 60)} hr`;
      return `Wait ${Math.round(min / 1440)} day(s)`;
    }
    case "time_of_day": return `Wait until ${hm(cfg.hour, cfg.minute)} (next occurrence)`;
    case "days_at_time": return `Wait ${cfg.days} day(s) then ${hm(cfg.hour, cfg.minute)}`;
    case "weekday_at_time": return `Wait until next ${days[cfg.weekday]} ${hm(cfg.hour, cfg.minute)}`;
  }
}