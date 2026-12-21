import canadian_airport_codes from '../data/canadian_airport_codes';
import international_airport_codes from '../data/international_airport_codes';
// import addDutyDuration from './addDutyDuration';
// import calcMealsDomBeforeInt from './calcMealsDomBeforeInt';
// import calcMealsDomAfterInt from './calcMealsDomAfterInt';
import calcMealsIntLayover from './calcMealsIntLayover';
// import getMealsFromSequenceDom from './getMealsFromSequenceDom';
import dayjs from 'dayjs';
import { duration } from 'dayjs';
import timezones from '../data/timezones';
import seqToDayJs from './seqToDayJs';
// import getShortDutyMealsBeforeInt from './getShortDutyMealsBeforeInt';
// import getShortDutyMealsAfterInt from './getShortDutyMealsAfterInt';

dayjs.extend(duration);

const base = '2025-08-01';
const dTZ = 'America/Toronto';
const dF = 'DD HH:mm ZZ';

export default async function getMealsFromSequence(pIdentifier, sequence = []) {
  // Always return an object so callers can destructure safely
  if (!Array.isArray(sequence) || sequence.length === 0) {
    return { meals: [], station: '' };
  }
  const meals = [];

  let intOutboundIndex = null;
  let intInboundIndex = null;
  let intLayoverIndex = null;

  // push meals to meal array
  const pushMeal = (mealStr, st = 'int') => {
    if (!mealStr) return;
    meals.push({
      index: meals.length,
      meals: mealStr,
      station: st,
    });
  };

  const pushMeals = (arr) => {
    if (Array.isArray(arr)) {
      arr.forEach((m) => {
        if (typeof m === 'string') pushMeal(m, 'YYZ');
        else if (m && m.meals) pushMeal(m.meals, m.station || 'YYZ');
      });
    }
  };

  //--- STEP 1: Loop through sequence to identify domestic segment prior to international departure (starting index, ending index),
  //--- domestic segment after international arrival (starting index, ending index), and international layover index.
  for (let i = 0; i < sequence.length; i++) {
    const cur = sequence[i];
    if (!cur) continue;

    // SPECIAL CASE: GRU-EZE shuttle
    if (cur.departureAirport == 'GRU' && cur.arrivalAirport == 'EZE') {
      const mealsFirstLayover = calcMealsIntLayover(
        sequence[i - 2].arrivalTime,
        sequence[i].departureTime,
        sequence[i - 1].layoverLength,
      );
      const mealsSecondLayover = calcMealsIntLayover(
        sequence[i + 1].arrivalTime,
        sequence[i + 3].departureTime,
        sequence[i + 2].layoverLength,
      );

      if (Array.isArray(mealsFirstLayover)) {
        mealsFirstLayover.forEach((m) => {
          if (typeof m === 'string') pushMeal(m, 'YYZ');
          else if (m && m.meals) pushMeal(m.meals, m.station || 'YYZ');
        });
      }

      if (Array.isArray(mealsSecondLayover)) {
        mealsSecondLayover.forEach((m) => {
          if (typeof m === 'string') pushMeal(m, 'YYZ');
          else if (m && m.meals) pushMeal(m.meals, m.station || 'YYZ');
        });
      }
      return { meals, station: 'GRU' };
    }

    // Find first international leg, outbound from Canada
    if (
      cur &&
      canadian_airport_codes.includes(cur.departureAirport) &&
      international_airport_codes.includes(cur.arrivalAirport) &&
      !intOutboundIndex
    ) {
      intOutboundIndex = i;
    }
    if (
      cur &&
      international_airport_codes.includes(cur.departureAirport) &&
      canadian_airport_codes.includes(cur.arrivalAirport)
    ) {
      // Find last international leg, inbound to Canada
      intInboundIndex = i;
    }

    // Find international layover index
    if (
      cur &&
      cur.hotelInfo &&
      international_airport_codes.includes(cur.layoverStation)
    ) {
      intLayoverIndex = i;
    }
  }

  //--- STEP 2: Loop through domestic segment prior to international departure to determine start time, end time, and length,
  //--- then calculate meals for the segment.
  // let elapsedTime = dayjs.tz(
  //   `${base} ${sequence[0].departureTime.slice(0, -2)}:${sequence[0].departureTime.slice(-2)}`,
  //   timezones[sequence[0].departureAirport],
  // );
  // let prevArrival;

  const seq = seqToDayJs(sequence);

  seq.forEach((item, i) => {
    if (item.type === 'flight') {
      console.log(
        `seq[${i}]      : ${item.departureTime.format(dF)} - ${item.arrivalTime.format(dF)}`,
      );
    } else {
      console.log(
        `seq[${i}] @ ${item.layoverStation}: ${item.layoverStart.tz(timezones[item.layoverStation], false).format(dF)} - ${item.layoverEnd.tz(timezones[item.layoverStation], false).format(dF)}`,
      );
    }
  });

  // console.log(JSON.stringify(seq));
  // const seq = sequence.map((item, i, arr) => {
  //   if (item.type === 'flight' && i < intOutboundIndex) {
  //     const deptTime = elapsedTime;
  //     let arrTime = deptTime
  //       .add(item.flightTime.slice(0, -2), 'hours')
  //       .add(item.flightTime.slice(-2), 'minutes')
  //       .tz(timezones[item.arrivalAirport], false);
  //     if (item.isDeadhead) {
  //       arrTime = arrTime
  //         .add(item.flightTime.slice(0, -2), 'hours')
  //         .add(item.flightTime.slice(-2), 'minutes')
  //         .set('minutes', item.arrivalTime.slice(-2))
  //         .tz(timezones[item.arrivalAirport], false);
  //     }
  //     console.log(`!!${deptTime} - ${arrTime}`);
  //     elapsedTime = arrTime;
  //     prevArrival = arrTime;
  //   }
  // });

  // if (intOutboundIndex > 0) {
  //   let tafb = dayjs.duration(0, 'minutes');
  //   let prior = [];
  //   for (let j = 0; j < intOutboundIndex; j++) {
  //     prior.push(seq[j]);
  //     if (seq[j].type === 'flight') {
  //       tafb = tafb
  //         .add(seq[j].flightTime.slice(0, -2) || 0, 'hours')
  //         .add(seq[j].flightTime.slice(-2), 'minutes');

  //       // add duty prior to first flight
  //       if (j === 0 && seq[j].isDeadhead) {
  //         tafb = tafb.add(30, 'minutes');
  //       } else if (j === 0 && !seq[j].isDeadhead) {
  //         tafb = tafb.add(1, 'hours');
  //       }

  //       // add flight time for DH flight
  //       if (seq[j].isDeadhead) {
  //         tafb = tafb
  //           .add(Number(seq[j].flightTime.slice(0, -2)) || 0, 'hours')
  //           .add(Number(seq[j].flightTime.slice(-2)), 'minutes');
  //         //last digit
  //       }
  //     } else if (seq[j].type === 'layover') {
  //       tafb = tafb
  //         .add(Number(seq[j].layoverLength.slice(0, -2)) || 0, 'hours')
  //         .add(Number(seq[j].layoverLength.slice(-2)), 'minutes');
  //       // .add(30, 'minutes'); // duty before Int flight
  //     }
  //   }
  //   console.log(JSON.stringify(prior));
  //   const domMealsBefore = await getMealsFromSequenceDom(
  //     pIdentifier,
  //     prior,
  //     tafb.format('HHmm'),
  //     true,
  //   );
  //   // domMealsBefore && pushMeals(domMealsBefore.meals);
  // }

  // //--- STEP 3: Calculate meals for international layover.
  let station;
  if (intLayoverIndex && seq[intLayoverIndex].layoverStation) {
    station = seq[intLayoverIndex].layoverStation || 'LHR';
    const layoverMeals = calcMealsIntLayover(
      seq[intLayoverIndex].layoverStart,
      seq[intLayoverIndex].layoverEnd,
      station,
    );
    layoverMeals && pushMeals(layoverMeals);
  } else if (seq && seq.length === 2) {
    station = seq[0].arrivalAirport;
  }

  // //--- STEP 4: Loop through domestic segment following international arrival to determine start time, end time, and length,
  // //--- then calculate meals for the segment.

  // if (intInboundIndex && intInboundIndex !== seq.length - 1) {
  //   let tafb = dayjs.duration(0, 'minutes');
  //   let after = [];
  //   for (let j = intInboundIndex + 1; j <= seq.length - 1; j++) {
  //     after.push(seq[j]);

  //     if (seq[j].type === 'flight') {
  //       tafb = tafb
  //         .add(seq[j].flightTime.slice(0, -2) || 0, 'hours')
  //         .add(seq[j].flightTime.slice(-2), 'minutes');

  //       // add duty prior to first flight
  //       if (j === seq.length - 1 && seq[j].isDeadhead) {
  //         tafb = tafb.add(0, 'minutes');
  //       } else if (j === seq.length - 1 && !seq[j].isDeadhead) {
  //         tafb = tafb.add(30, 'minutes');
  //       }

  //       // add flight time for DH flight
  //       if (seq[j].isDeadhead) {
  //         tafb = tafb
  //           .add(Number(seq[j].flightTime.slice(0, -2)) || 0, 'hours')
  //           .add(Number(seq[j].flightTime.slice(-2)), 'minutes');
  //         //last digit
  //       }
  //     } else if (seq[j].type === 'layover') {
  //       tafb = tafb
  //         .add(Number(seq[j].layoverLength.slice(0, -2)) || 0, 'hours')
  //         .add(Number(seq[j].layoverLength.slice(-2)), 'minutes');
  //       // .add(30, 'minutes'); // duty before Int flight

  //       if (seq.at(-1).isDeadhead) {
  //         tafb = tafb.add(15, 'minutes'); // 15 for international deplaning
  //       } else {
  //         tafb = tafb.add(30, 'minutes'); // 15 for international depalaning, 15 for domestic deplaning
  //       }
  //     }
  // }

  //   const domMealsAfter = await getMealsFromSequenceDom(
  //     pIdentifier,
  //     after,
  //     tafb.format('HHmm'),
  //     true,
  //   );
  // domMealsAfter && pushMeals(domMealsAfter.meals);

  //   let segmentLength = '0';

  //   for (let j = intInboundIndex + 1; j < seq.length; j++) {
  //     const item = seq[j];
  //     if (!item) continue;

  //     if (item.hotelInfo && item.layoverLength) {
  //       segmentLength = addDutyDuration(segmentLength, item.layoverLength);
  //     }

  //     if (item.flightTime && item.isDeadhead) {
  //       segmentLength = addDutyDuration(segmentLength, item.flightTime);
  //       segmentLength = addDutyDuration(segmentLength, item.flightTime);
  //     } else if (item.flightTime && !item.isDeadhead) {
  //       segmentLength = addDutyDuration(segmentLength, item.dutyTime);
  //     }
  //   }

  //   const arrivalTime =
  //     seq[intInboundIndex] && seq[intInboundIndex].arrivalTime;
  //   const finalArrival = seq.at(-1) && seq.at(-1).arrivalTime;
  //   const finalDutyEnd = seq.at(-1) && seq.at(-1).dutyEnd;
  //   let domMealsAfterInt;

  //   if (Number(segmentLength.slice(0, -2)) < 17) {
  //     // console.log(`short segment length: ${Number(segmentLength)}`);
  //     if (arrivalTime && finalDutyEnd) {
  //       const domMealsAfterInt = getShortDutyMealsAfterInt(
  //         arrivalTime,
  //         finalDutyEnd,
  //       );
  //       domMealsAfterInt && pushMeals([domMealsAfterInt]);
  //     }
  //   } else {
  //     if (arrivalTime && finalArrival && finalDutyEnd) {
  //       domMealsAfterInt = calcMealsDomAfterInt(
  //         arrivalTime,
  //         finalArrival,
  //         finalDutyEnd,
  //         segmentLength,
  //       );
  //       domMealsAfterInt && pushMeals(domMealsAfterInt);
  //       console.log(`domAfter: ${domMealsAfterInt}`);
  //     }
  //   }
  // }

  if (meals) {
    // console.log(`{meals, station}: ${JSON.stringify(meals)} --${station}`);
    return { meals, station: station };
  } else {
    return { meals: [], station };
  }
}
