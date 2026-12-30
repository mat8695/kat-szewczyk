export interface Exhibition {
  date: string;
  title: string;
  kind: string;
  place: string;
}

export const EXHIBITIONS: Exhibition[] = [
  {
    date: "6 / 12 / 2025",
    title: "The Real Life Love Story",
    kind: "solo exhibition",
    place: "Design Institute / Kielce / Poland",
  },
  {
    date: "1 / 10 / 2025",
    title: "I Can Design Any Product\nbut I Don’t Want to Become One",
    kind: "solo exhibition",
    place: "Gallery Level 2 / Kielce / Poland",
  },
  {
    date: "29 / 11 / 2025",
    title: "TYPE TEXT | Revolution\nTypography in the service of change",
    kind: "group exhibition",
    place: "Galeria Wschodnia / Łódź / Poland",
  },
];
