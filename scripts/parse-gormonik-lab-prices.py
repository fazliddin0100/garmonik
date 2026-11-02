"""Parse LABORATORIYA TAHLILLARI from GORMONIK PDF -> JSON for lab_price_items."""
from __future__ import annotations

import json
import re
from pathlib import Path

PDF = Path(r"C:\Users\coder\Downloads\Telegram Desktop\GORMONIK_narxlar_royxati.pdf")
OUT = Path(__file__).with_name("gormonik-lab-prices.json")
TXT = Path(__file__).with_name("_gormonik_prices_extract.txt")

NOISE = {
    "№",
    "Tahlil / xizmat nomi",
    "Narxi, so'm",
    "LABORATORIYA TAHLILLARI",
}


def parse_price(line: str) -> int | None:
    s = line.strip()
    if s in {"—", "–", "-"}:
        return -1  # unpriced marker
    digits = re.sub(r"\s+", "", s)
    if not digits.isdigit():
        return None
    value = int(digits)
    if value < 1000:  # page nums / tiny junk
        return None
    return value


def is_code(line: str) -> bool:
    """PDF group codes: 00001..00047 or rare 043 — not list indexes 1..30."""
    s = re.sub(r"\s+", "", line.strip())
    if re.fullmatch(r"0\d{4}", s):
        return True
    if re.fullmatch(r"\d{5}", s):
        return True
    if re.fullmatch(r"\d{3}", s) and int(s) >= 40:
        return True
    return False


def is_index(line: str) -> bool:
    s = line.strip()
    return bool(re.fullmatch(r"\d{1,2}", s)) and 1 <= int(s) <= 39


def extract_text() -> str:
    from pypdf import PdfReader

    reader = PdfReader(str(PDF))
    text = "\n".join((page.extract_text() or "") for page in reader.pages)
    TXT.write_text(text, encoding="utf-8")
    return text


def parse_lab_items(text: str) -> list[dict]:
    start = text.find("LABORATORIYA TAHLILLARI")
    if start < 0:
        raise SystemExit("LABORATORIYA TAHLILLARI topilmadi")
    end = text.find("\nIZOH", start)
    section = text[start:end] if end > 0 else text[start:]
    raw = [ln.strip() for ln in section.splitlines() if ln.strip() and ln.strip() not in NOISE]

    items: list[dict] = []
    group = "Laboratoriya"
    i = 0
    while i < len(raw):
        line = raw[i]

        # Skip lone page numbers (1-2 digits) that are not followed by a test name+price pattern
        if is_index(line) and int(line) <= 20 and i + 1 < len(raw) and is_code(raw[i + 1]):
            i += 1
            continue

        if is_code(line):
            code = re.sub(r"\s+", "", line)
            # Collect following name lines until price, dash, index, or next code
            names: list[str] = []
            j = i + 1
            while j < len(raw):
                nxt = raw[j]
                if is_code(nxt) or parse_price(nxt) is not None or nxt in {"—", "–", "-"}:
                    break
                if is_index(nxt):
                    break
                names.append(nxt)
                j += 1
            # unique consecutive
            uniq: list[str] = []
            for n in names:
                if not uniq or uniq[-1] != n:
                    uniq.append(n)
            if uniq:
                group = uniq[0]
            if j < len(raw):
                price = parse_price(raw[j])
                if price is not None and price > 0:
                    items.append({
                        "name": group,
                        "price": price,
                        "group_name": "Laboratoriya asosiy",
                        "prep": f"Kod: {code}",
                    })
                    i = j + 1
                    continue
                if price == -1 or (j < len(raw) and raw[j] in {"—", "–", "-"}):
                    i = j + 1
                    continue
            i = j
            continue

        # Numbered row: index, name, price
        if is_index(line) and i + 2 < len(raw):
            name = raw[i + 1]
            price = parse_price(raw[i + 2])
            if is_code(name) or name in NOISE:
                i += 1
                continue
            if price == -1:
                i += 3
                continue
            if price is None:
                i += 1
                continue
            items.append({
                "name": name,
                "price": price,
                "group_name": group,
                "prep": "",
            })
            i += 3
            continue

        i += 1

    seen: set[str] = set()
    out: list[dict] = []
    for item in items:
        key = f"{item['group_name'].casefold()}::{item['name'].casefold()}"
        if key in seen:
            continue
        seen.add(key)
        out.append(item)
    return out


def main() -> None:
    text = extract_text()
    items = parse_lab_items(text)
    OUT.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Parsed {len(items)} lab items -> {OUT.name}")
    groups: dict[str, int] = {}
    for item in items:
        groups[item["group_name"]] = groups.get(item["group_name"], 0) + 1
    for name, count in list(groups.items())[:12]:
        print(f"  {count:3d}  {name}")
    print("  …")
    for row in items[:6]:
        print(f"  · {row['name']} — {row['price']:,} ({row['group_name']})")


if __name__ == "__main__":
    main()
