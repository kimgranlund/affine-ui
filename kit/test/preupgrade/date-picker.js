// <ui-date-picker> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: "A value", markup: '<ui-date-picker aria-label="Day" value="2026-01-02" placeholder="yyyy-mm-dd"></ui-date-picker>' },
  { title: "A time's placeholder", markup: '<ui-date-picker aria-label="Alarm" mode="time" placeholder="hh:mm"></ui-date-picker>' },
];
