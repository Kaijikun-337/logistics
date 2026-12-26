/**
 * The supplied Gross Board screenshot as a matrix, so the dashboard can be
 * tried without a file. Same shape the parser has to cope with:
 * banner row, unlabelled column D, `12 October` headers, merged identity cells,
 * a fleet-totals row, a totals-only "Demo rollup" rollup, statuses written into the
 * Load # row, and totals on the third sub-row.
 */
export const GROSS_BOARD_SAMPLE: string[][] = [
  ["", "See Gross Archive", "Dont use comments. Use notes. comments not saved in archive", "", "", "", "", "", "", "", "", "", "", "", ""],
  [
    "",
    "Driver Name",
    "Truck #",
    "",
    "12 October",
    "13 October",
    "14 October",
    "15 October",
    "16 October",
    "17 October",
    "18 October",
    "Total $",
    "Total Mile",
    "Per Mile",
    "Manager's Comments",
  ],
  ["", "", "", "", "", "", "", "", "", "", "", "$40,825", "13,598", "$3.00", ""],
  ["", "Demo rollup", "", "", "", "", "", "", "", "", "", "$40,825", "13,598", "$3.00", ""],

  // 1 — DEMO DRIVER 1
  ["1", "DEMO DRIVER 1", "# D101", "Rate", "$1,600", "$1,800", "$1,350", "$950", "", "$1,300", "$1,200", "", "", "", ""],
  ["", "", "", "Mile", "427", "450", "228", "329", "", "395", "342", "", "", "", ""],
  ["", "", "", "Load #", "0000010", "0000011", "0000012", "0000013", "HOME", "0000014", "0000015", "$8,200", "2,171", "$3.78", ""],

  // 2 — DEMO DRIVER 2
  ["2", "DEMO DRIVER 2", "# D102", "Rate", "", "$3,750", "", "$2,400", "", "$4,350", "", "", "", "", ""],
  ["", "", "", "Mile", "", "1,077", "", "814", "", "1,709", "", "", "", "", ""],
  ["", "", "", "Load #", "HOME", "0000016", "ENROUTE", "0000017", "0000018", "", "ENROUTE", "$10,500", "3,600", "$2.92", ""],

  // 3 — DEMO DRIVER 3
  ["3", "DEMO DRIVER 3", "# D103", "Rate", "ENROUTE", "$1,800", "$2,600", "Wanted to rest", "5500", "", "", "", "", "", ""],
  ["", "", "", "Mile", "", "697", "1,180", "2,083", "", "", "", "", "", "", ""],
  ["", "", "", "Load #", "", "0000019", "0000020", "0000021", "", "", "ENROUTE", "$9,900", "3,960", "$2.50", "-"],

  // 4 — DEMO DRIVER 4
  ["4", "DEMO DRIVER 4", "# D104", "Rate", "$4,500", "", "", "", "", "", "", "", "", "", ""],
  ["", "", "", "Mile", "1,235", "", "", "", "", "", "", "", "", "", ""],
  ["", "", "", "Load #", "0000022", "ENROUTE", "HOME", "", "", "", "", "$4,500", "1,235", "$3.64", ""],

  // 5 — DEMO DRIVER 5
  ["5", "DEMO DRIVER 5", "# D105", "Rate", "$1,025", "", "$2,700", "", "$4,000", "", "", "", "", "", ""],
  ["", "", "", "Mile", "410", "", "913", "", "1,309", "", "", "", "", "", ""],
  ["", "", "", "Load #", "0000023", "WAITED FOR CO-DRIVER", "0000024", "OOS", "0000025", "", "ENROUTE", "$7,725", "2,632", "$2.94", ""],
];

export const GROSS_BOARD_SAMPLE_FILE = "gross board week 42.xlsx";
