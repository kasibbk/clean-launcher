import { useEffect, useState } from 'react';
import { DayPeriod } from '../types/launcher';

export interface FormattedTime {
  digits: string;
  period: string;
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatTime(
  date: Date,
  use24Hour: boolean,
  showSeconds: boolean
): FormattedTime {
  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  if (use24Hour) {
    const hh = String(hours24).padStart(2, '0');
    return {
      digits: showSeconds ? `${hh}:${minutes}:${seconds}` : `${hh}:${minutes}`,
      period: '',
    };
  }

  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  return {
    digits: showSeconds ? `${hours12}:${minutes}:${seconds}` : `${hours12}:${minutes}`,
    period,
  };
}

export function formatDate(date: Date): string {
  const weekday = WEEKDAYS[date.getDay()];
  const month = MONTHS[date.getMonth()];
  const day = date.getDate();
  return `${weekday}, ${month} ${day}`;
}

export function getDayPeriod(date: Date): DayPeriod {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function getGreeting(period: DayPeriod): string {
  switch (period) {
    case 'morning':
      return 'Good Morning';
    case 'afternoon':
      return 'Good Afternoon';
    case 'evening':
      return 'Good Evening';
    case 'night':
      return 'Good Night';
  }
}

export function useClock(use24Hour: boolean, showSeconds: boolean) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const period = getDayPeriod(now);
  return {
    now,
    time: formatTime(now, use24Hour, showSeconds),
    dateLabel: formatDate(now),
    dayPeriod: period,
    greeting: getGreeting(period),
  };
}
