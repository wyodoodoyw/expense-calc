import dayjs from 'dayjs';
import timezones from '../data/timezones.js';

const base = '2025-08-01';
const dTZ = 'America/Toronto';
const dF = 'DD HH:mm ZZ';

//--- Loop through sequence and convert flight time strings to dayjs() objects

const seqToDayJs = (sequence) => {
  let elapsedTime = dayjs.tz(
    `${base} ${sequence[0].departureTime.slice(0, -2)}:${sequence[0].departureTime.slice(-2)}`,
    timezones[sequence[0].departureAirport],
  );

  let prevArrival;
  const seq = sequence.map((item, i, arr) => {
    // First in sequence
    if (i === 0 && !arr[i + 1]) {
      console.log(`!!! logged`);
      const deptTime = elapsedTime;
      let arrTime = deptTime
        .add(item.flightTime.slice(0, -2), 'hours')
        .add(item.flightTime.slice(-2), 'minutes')
        .tz(timezones[item.arrivalAirport], false);
      if (item.isDeadhead) {
        arrTime = arrTime
          .add(item.flightTime.slice(0, -2), 'hours')
          .add(item.flightTime.slice(-2), 'minutes')
          .set('minutes', item.arrivalTime.slice(-2))
          .tz(timezones[item.arrivalAirport], false);
      }
      console.log(`!!${deptTime} - ${arrTime}`);
      elapsedTime = arrTime;
      prevArrival = arrTime;
      return {
        ...item,
        departureTime: deptTime,
        arrivalTime: arrTime,
      };
      // flight and sit
    } else if (
      item.type !== 'layover' &&
      arr[i + 1] &&
      arr[i + 1].type === 'flight'
    ) {
      const deptTime = elapsedTime;
      let arrTime = deptTime
        .add(item.flightTime.slice(0, -2), 'hours')
        .add(item.flightTime.slice(-2), 'minutes')
        .tz(timezones[item.arrivalAirport], false);
      if (item.isDeadhead) {
        arrTime = arrTime
          .add(item.flightTime.slice(0, -2), 'hours')
          .add(item.flightTime.slice(-2), 'minutes')
          .set('minutes', item.arrivalTime.slice(-2))
          .tz(timezones[item.arrivalAirport], false);
      }
      // determine number of minutes on airport sit
      let sitEnd = arrTime;
      while (
        Number(sitEnd.format('HHmm')) !== Number(arr[i + 1].departureTime)
      ) {
        sitEnd = sitEnd.add(1, 'minute');
      }
      elapsedTime = sitEnd;
      prevArrival = arrTime;
      return {
        ...item,
        departureTime: deptTime,
        arrivalTime: arrTime,
      };
      // flight
    } else if (item.type === 'flight') {
      const deptTime = elapsedTime;
      let arrTime = deptTime
        .add(item.flightTime.slice(0, -2), 'hours')
        .add(item.flightTime.slice(-2), 'minutes')
        .tz(timezones[item.arrivalAirport], false);
      if (item.isDeadhead) {
        arrTime = arrTime
          .add(item.flightTime.slice(0, -2), 'hours')
          .add(item.flightTime.slice(-2), 'minutes')
          .set('minutes', item.arrivalTime.slice(-2));
      }
      elapsedTime = arrTime;
      prevArrival = arrTime;
      return {
        ...item,
        departureTime: deptTime,
        arrivalTime: arrTime,
      };
      //layover
    } else if (item.type === 'layover') {
      const layoverStart = prevArrival;
      console.log(`layoverStart: ${layoverStart.format('MM-DD HH:mm')}`);
      let layoverEnd = layoverStart
        .add(item.layoverLength.slice(0, -2), 'hours')
        .add(item.layoverLength.slice(-2), 'minutes');
      if (arr[i - 1] && !arr[i - 1].isDeadhead) {
        // not deadhead before layover
        layoverEnd = layoverEnd.add(15, 'minutes');
      }
      if (arr[i + 1] && !arr[i + 1].isDeadhead) {
        // not deadhead after layover
        layoverEnd = layoverEnd.add(1, 'hours');
      }
      elapsedTime = layoverEnd;
      return {
        ...item,
        layoverStart: layoverStart,
        layoverEnd: layoverEnd,
      };
    }
  });
  return seq;
};

export default seqToDayJs;
