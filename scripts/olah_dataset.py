"""Olah FIFA17_official_data.csv menjadi statistik dan js/data-pemain.js.

Pemakaian:
    python scripts/olah_dataset.py path/ke/FIFA17_official_data.csv

Dataset: FIFA Player Stats Database (FIFA23 Official Dataset), Kaggle
https://www.kaggle.com/datasets/bryanb/fifa-player-stats-database
Butuh: pandas (pip install pandas)
"""
import json
import sys

import pandas as pd

if len(sys.argv) < 2:
    sys.exit(__doc__)

df = pd.read_csv(sys.argv[1], usecols=["Name", "Club", "Position", "Best Position", "Overall"])
df["Name"] = df["Name"].astype(str).str.strip()
df["Pos"] = df["Position"].astype(str).str.replace(r"<[^>]*>", "", regex=True).str.strip()
berklub = df.dropna(subset=["Club"])
per_klub = berklub.groupby("Club").size()
inti = berklub[~berklub["Pos"].isin(["SUB", "RES", "nan"])].groupby("Club").size()

print("Jumlah pemain              :", len(df))
print("Pemain yang punya klub     :", len(berklub))
print("Jumlah klub                :", len(per_klub))
print("Pemain per klub (min-maks) :", per_klub.min(), "-", per_klub.max())
print("Klub dengan tepat 11 inti  :", int((inti == 11).sum()), "dari", len(per_klub))
print("Pemain per posisi terbaik  :")
jumlah = df["Best Position"].value_counts()
for pos, n in jumlah.items():
    print(f"  {pos:4s} {n}")

# Nama pemain dikelompokkan menurut posisi terbaik (Best Position),
# diurutkan dari rating (Overall) tertinggi.
posisi = {}
for pos, grup in df.sort_values("Overall", ascending=False).groupby("Best Position", sort=False):
    posisi[pos] = grup["Name"].tolist()

with open("js/data-pemain.js", "w", encoding="utf-8") as f:
    f.write("/* Pemain FIFA17 dikelompokkan menurut posisi terbaik (Best Position), hasil scripts/olah_dataset.py */\n")
    f.write("window.PEMAIN_FIFA17=" + json.dumps({"jumlah": len(df), "posisi": posisi}, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("js/data-pemain.js diperbarui.")
