import argparse
import csv
import io
from pathlib import Path

import pandas as pd


REQUIRED_HEADERS = [
    "sort_no",
    "label_no",
    "status",
    "horse_name",
    "chinese_horse_name",
    "rating",
    "jockey",
    "stable",
    "trainer",
    "jockey_changed",
    "jockey_weight",
    "last_race",
    "form",
    "runs",
    "wins",
    "second",
    "third",
    "stakes",
    "gate_no",
    "prev_weight",
    "current_weight",
    "silk_png",
]


def to_csv_text(headers, rows):
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(headers)
    for r in rows:
        w.writerow([r.get(h, "") for h in headers])
    return buf.getvalue()


def read_lt_sheet(xlsx_path):
    df = pd.read_excel(xlsx_path, sheet_name="LT", header=None)
    races = {}
    current = None

    for _, row in df.iterrows():
        c0 = row[0]
        c1 = row[1]
        c2 = row[2]
        c3 = row[3]

        # Runner row (col 1 contains RUNNER/EA/SCR)
        if isinstance(c1, str) and c1.strip().upper() in {"RUNNER", "EA", "SCR"}:
            if current is None:
                continue
            races[current]["rows"].append(row)
            continue

        # Header row: track column contains TRACK and distance like 1100M
        if (
            pd.notna(c0)
            and isinstance(c0, (int, float))
            and float(c0).is_integer()
            and isinstance(c1, str)
            and isinstance(c2, str)
            and "TRACK" in c2.upper()
            and isinstance(c3, str)
            and c3.strip().upper().endswith("M")
        ):
            race_no = int(c0)
            title = str(c1).strip()
            track = str(c2).strip()
            dist = str(c3).strip()
            date = row[4]
            time = str(row[5]).strip() if pd.notna(row[5]) else ""

            date_str = ""
            if pd.notna(date):
                dt = pd.to_datetime(date, errors="coerce")
                if pd.notna(dt):
                    date_str = f"{dt.day}/{dt.month}/{dt.year}"
                else:
                    date_str = str(date).strip()

            races[race_no] = {
                "meta": {
                    "race_no": str(race_no),
                    "race_title": title,
                    "track": track,
                    "distance": dist,
                    "race_date": date_str,
                    "race_time": time,
                },
                "rows": [],
            }
            current = race_no

    return races


def normalize_cell(row, idx):
    if idx not in row.index:
        return ""
    v = row[idx]
    if pd.isna(v):
        return ""
    return str(v).strip()


def build_runner_rows(rows):
    out = []
    for row in rows:
        rr = {
            "sort_no": normalize_cell(row, 0),
            "label_no": normalize_cell(row, 0),
            "status": normalize_cell(row, 1).upper(),
            "horse_name": normalize_cell(row, 2),
            "chinese_horse_name": normalize_cell(row, 3),
            "rating": normalize_cell(row, 4),
            "jockey": normalize_cell(row, 5),
            "stable": normalize_cell(row, 6),
            "trainer": normalize_cell(row, 7),
            "jockey_changed": normalize_cell(row, 8).upper(),
            "jockey_weight": normalize_cell(row, 9),
            "last_race": normalize_cell(row, 10),
            "form": normalize_cell(row, 11),
            "runs": normalize_cell(row, 12),
            "wins": normalize_cell(row, 13),
            "second": normalize_cell(row, 14),
            "third": normalize_cell(row, 15),
            "stakes": normalize_cell(row, 16),
            "gate_no": normalize_cell(row, 17),
            "prev_weight": normalize_cell(row, 18),
            "current_weight": "",
            "silk_png": "",
        }
        out.append(rr)
    return out


def write_prepped(prepped_dir, races, race_numbers):
    for race_no in race_numbers:
        if race_no not in races:
            print(f"Skip race{race_no}: not found in LT sheet")
            continue

        race_dir = prepped_dir / f"race{race_no}"
        race_dir.mkdir(parents=True, exist_ok=True)

        meta = races[race_no]["meta"]
        meta_csv = to_csv_text(
            ["race_no", "race_title", "track", "distance", "race_date", "race_time"],
            [meta],
        )
        runners = build_runner_rows(races[race_no]["rows"])
        runners_csv = to_csv_text(REQUIRED_HEADERS, runners)

        (race_dir / "race_meta.csv").write_text(meta_csv, encoding="utf-8")
        (race_dir / "race_runners.csv").write_text(runners_csv, encoding="utf-8")

        print(f"Wrote race{race_no}: {len(runners)} runners")


def main():
    parser = argparse.ArgumentParser(description="Import LT sheet into prepped races")
    parser.add_argument("xlsx", help="Path to the RP*.xlsx file")
    parser.add_argument(
        "--prepped-dir",
        default=str(Path(__file__).resolve().parents[1] / "data" / "prepped"),
        help="Prepped directory (default: data/prepped)",
    )
    parser.add_argument(
        "--races",
        default="1-6",
        help="Race numbers, e.g. 1-6 or 1,2,3,4,5,6",
    )
    args = parser.parse_args()

    xlsx_path = Path(args.xlsx)
    if not xlsx_path.exists():
        raise SystemExit(f"XLSX not found: {xlsx_path}")

    prepped_dir = Path(args.prepped_dir)
    races = read_lt_sheet(xlsx_path)

    race_numbers = []
    if "-" in args.races:
        start, end = args.races.split("-", 1)
        race_numbers = list(range(int(start), int(end) + 1))
    else:
        race_numbers = [int(x.strip()) for x in args.races.split(",") if x.strip()]

    write_prepped(prepped_dir, races, race_numbers)


if __name__ == "__main__":
    main()
