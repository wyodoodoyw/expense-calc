// import stringToTime from './stringToTime';
// import calcLayoverDays from './calcLayoverDays';
import timezones from '../data/timezones';

const layoverStart = (start) => {
  if (start.isBefore(start.set({ hour: 12, minute: 30 }), 'minute')) {
    return 'ANFU';
  } else if (
    start.isAfter(start.set({ hour: 12, minute: 30 }), 'minute') &&
    start.isBefore(start.set({ hour: 13, minute: 31 }), 'minute')
  ) {
    return 'NFU';
  } else if (start.isAfter(start.set({ hour: 13, minute: 31 }), 'minute')) {
    return 'FU';
  }
};

const layoverEnd = (end) => {
  if (
    end.isAfter(end.set({ hour: 6, minute: 59 }), 'minute') &&
    end.isBefore(end.set({ hour: 11, minute: 29 }), 'minutes')
  ) {
    return 'A';
  } else if (
    end.isAfter(end.set({ hour: 11, minute: 29 }), 'minute') &&
    end.isBefore(end.set({ hour: 16, minute: 59 }), 'minutes')
  ) {
    return 'AN';
  } else if (
    end.isAfter(end.set({ hour: 16, minute: 59 }), 'minute') &&
    end.isBefore(end.set({ hour: 21, minute: 59 }), 'minutes')
  ) {
    return 'ANF';
  } else if (
    end.isAfter(end.set({ hour: 21, minute: 59 }), 'minute') ||
    end.isBefore(end.set({ hour: 1, minute: 0 }).add(1, 'day'), 'minute')
  ) {
    return 'ANFU';
  }
};

const calcMealsIntLayover = (start, end, station) => {
  const collector = [];

  const startMeals = layoverStart(start.tz(timezones['YUL'], true));
  if (startMeals) {
    collector.push({
      index: collector.length,
      meals: layoverStart(start),
      station: station,
    });
  }

  console.log(
    `start: ${start.format('MM-DD HH:mm')} startMeals: ${startMeals}`,
  );
  // Adjust for full days on layover
  // for (let i = 1; i <= calcLayoverDays(start, end, length); i++) {
  console.log(
    `calcLayoverDays: end: ${end.tz(timezones['ATH'], true)} start: ${start.tz(timezones['ATH'], true)} diff: ${end.diff(start, 'day')}`,
  );
  const layoverDays = end.diff(start, 'day');
  console.log(`layoverDays: ${layoverDays}`);
  for (let i = 1; i <= layoverDays; i++) {
    collector.push({
      index: collector.length,
      meals: 'ANFU',
      station: station,
    });
  }
  const endMeals = layoverEnd(end);
  if (endMeals) {
    collector.push({
      index: collector.length,
      meals: layoverEnd(end),
      station: station,
    });
  }
  return collector;
};

export default calcMealsIntLayover;
