export interface PushEventLike {
  type?: string;
  created_at?: string;
}

/**
 * Public PushEvent rows whose date falls in the period.
 * `complete` is true only when the oldest event is at or before the period start
 * and the caller did not hit GitHub's event cap. GitHub lists about 90 days.
 */
export function countPushes(
  events: PushEventLike[],
  period: { from: string; to: string },
  capped: boolean,
): { count: number; complete: boolean } {
  const from = Date.parse(period.from);
  const to = Date.parse(period.to);
  let count = 0;
  let oldest = Number.POSITIVE_INFINITY;
  for (const event of events) {
    if (!event.created_at) continue;
    const time = Date.parse(event.created_at);
    if (Number.isNaN(time)) continue;
    if (time < oldest) oldest = time;
    if (event.type === "PushEvent" && time >= from && time <= to) count += 1;
  }
  return { count, complete: oldest <= from && !capped };
}
