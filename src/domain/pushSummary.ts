import type { StateV3 } from '../application/repository';
import { activityFor, activityLabel } from './dayActivity';
import type { DayIso } from './calendar';
import { visibleMeals } from './diet';

export function buildPushSummary(state: StateV3, day: DayIso) {
 const { plan, diet } = state.catalog;
 const { sched } = state.settings;
 const workouts = sched.map((_, weekday) => {
  const activity = activityFor({ sched, weekday, alt: plan.alt });
  if (activity.kind === 'rest') return null;
  const name = activity.kind === 'gym' ? plan.sess[activity.sessionId]?.name : undefined;
  return activityLabel(activity, name);
 });
 const record = state.history.days[day];
 const override = record?.over && plan.sess[record.over]?.name;
 const pending = visibleMeals(diet).filter(meal => !record?.diet?.eaten?.[meal] && !record?.diet?.skip?.[meal]).length;
 return { workouts, ...(override ? { todayWorkout: { day, name: override } } : {}), diet: { day, pending } };
}
