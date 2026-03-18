export interface TimetableData {
  [day: string]: {
    [period: string]: {
      [className: string]: string;
    };
  };
}

export interface AffectedSlot {
  day: string;
  period: string;
  className: string;
  freeTeachers: string[];
}

export interface SavedTimetable {
  id: number;
  timetable: TimetableData;
  created_at: string;
}
