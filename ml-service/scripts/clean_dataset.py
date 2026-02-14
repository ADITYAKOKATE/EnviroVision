import csv
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(SCRIPT_DIR)
FILE = os.path.join(BASE_DIR, "data", "training_dataset.csv")

if not os.path.exists(FILE):
    print(f"File {FILE} not found.")
    exit(1)

clean_rows = []
bad_count = 0
header = None

with open(FILE, 'r', encoding='utf-8') as f:
    reader = csv.reader(f)
    try:
        header = next(reader)
    except StopIteration:
        print("Empty file")
        exit(1)
        
    expected_cols = 13
    if len(header) != expected_cols:
        print(f"Header has {len(header)} cols: {header}")
        # If header is only 7 cols, maybe line 1 is wrong?
        # But view_file showed 13 cols.
        # Maybe utf-8 issues?
        pass

    clean_rows.append(header)
    
    for row in reader:
        if len(row) == expected_cols:
            clean_rows.append(row)
        else:
            bad_count += 1
            # print(f"Removing bad row ({len(row)}): {row}")

print(f"Original file length: {len(clean_rows) + bad_count}")
print(f"Found {len(clean_rows)-1} good rows and {bad_count} bad rows.")

with open(FILE, 'w', newline='', encoding='utf-8') as f:
    writer = csv.writer(f)
    writer.writerows(clean_rows)

print(f"Overwrote {FILE} with clean data.")
