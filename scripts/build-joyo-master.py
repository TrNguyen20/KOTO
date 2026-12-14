#!/usr/bin/env python3
"""
KOTO Master Jōyō Kanji (2,136) & N2-N1 Vocabulary Pipeline
=========================================================

Merges authoritative open datasets with KOTO's curated 616-Kanji curriculum:
  1. KOTO Existing Data (Highest Priority - Preserves lesson, sourceId, mnemonic, hanViet, compounds)
  2. davidluzgouveia/kanji-data (kanji-jouyou.json: 2,136 Jōyō list + JLPT N5-N1 + grade + freq)
  3. EDRDG KANJIDIC2 (kanjidic2.xml.gz: classical Kangxi radical #, strokes, readings, English)
  4. KanjiVG (kanjivg.xml.gz: 109x109 SVG stroke paths + <g kvg:element/position/radical> tree)
  5. KanjiDictVN / hvdic.thivien.net + Unicode Unihan (Vietnamese meanings & Hán-Việt readings)
  6. JMdict Common + Javidic + Hoang8f JDict (N5-N1 bilingual Japanese-Vietnamese-English compounds)

Outputs:
  - lib/kanji-joyo-master.json         (Metadata patches for 616 + 1,520 extended Jōyō Kanji)
  - lib/kanjivg-joyo-index.json        (O(1) char -> joyo1..joyo6 pack router)
  - lib/kanjivg-joyo-{1..6}.json       (Lazy-loaded SVG stroke chunks for ~1,520 new Jōyō Kanji)
  - lib/kanji-vocab-joyo-{pack}.json   (Lazy-loaded compound word chunks by JLPT level)

Usage:
  python3 scripts/build-joyo-master.py [--download]
"""

from __future__ import annotations

import argparse
import gzip
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
LIB_DIR = ROOT_DIR / "lib"
CACHE_DIR = Path(os.environ.get("KOTO_PIPELINE_CACHE", "/tmp/koto-pipeline-cache"))

SOURCES = {
    "kanji-jouyou.json": "https://raw.githubusercontent.com/davidluzgouveia/kanji-data/master/kanji-jouyou.json",
    "kanjidic-vn.zip": "https://github.com/trungnt2910/KanjiDictVN/releases/download/trungnt2910.hannom.20251225-154650.kanjidic2.2025-345/KANJIDIC_vietnamese.zip",
    "kanjidic2.xml.gz": "https://www.edrdg.org/kanjidic/kanjidic2.xml.gz",
    "kanjivg.xml.gz": "https://github.com/KanjiVG/kanjivg/releases/download/r20260714/kanjivg-20260714.xml.gz",
    "jmdict-eng-common.json.zip": "https://github.com/scriptin/jmdict-simplified/releases/download/3.6.2%2B20261208010459/jmdict-eng-common-3.6.2%2B20261208010459.json.zip",
    "Unihan.zip": "https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip",
    "javidic.zip": "https://raw.githubusercontent.com/vimitan/tu-dien-nhat-viet-yomitan/main/dicts/javidic.zip",
    "hoang8f_jdict.zip": "https://raw.githubusercontent.com/vimitan/tu-dien-nhat-viet-yomitan/main/dicts/hoang8f_jdict.zip",
}

KANJI_RE = re.compile(r"[\u4e00-\u9faf]")

# Extended Shinjitai -> Kyujitai bridge for Jōyō Kanji not yet in KYUJITAI_MAP
EXTRA_KYUJITAI_MAP: dict[str, str] = {
    "渉": "涉",
    "絶": "絕",
    "渇": "渴",
    "雑": "雜",
    "蔵": "藏",
    "縦": "縱",
    "廃": "廢",
    "縄": "繩",
    "塁": "壘",
    "恵": "惠",
    "掲": "揭",
    "稲": "稻",
    "駆": "驅",
    "瀬": "瀨",
    "蛍": "螢",
    "竜": "龍",
    "涙": "淚",
    "塀": "塀",
    "駄": "馱",
    "釈": "釋",
    "陥": "陷",
    "寛": "寬",
    "舗": "舖",
    "粛": "肅",
    "髄": "髓",
    "摂": "攝",
    "醸": "釀",
    "閲": "閱",
    "鶏": "鷄",
    "鋳": "鑄",
    "渓": "溪",
    "桟": "棧",
    "壱": "壹",
    "薫": "薰",
    "曽": "曾",
    "痩": "瘦",
    "弐": "貳",
    "併": "倂",
    "侮": "侮",
    "免": "免",
    "勉": "勉",
    "勤": "勤",
    "卑": "卑",
    "喝": "喝",
    "嘆": "嘆",
    "器": "器",
    "墨": "墨",
    "層": "層",
    "履": "履",
    "廊": "廊",
    "徴": "徵",
    "徳": "德",
    "憎": "憎",
    "懲": "懲",
    "敏": "敏",
    "既": "既",
    "暑": "暑",
    "梅": "梅",
    "海": "海",
    "漢": "漢",
    "煮": "煮",
    "社": "社",
    "祈": "祈",
    "祉": "祉",
    "祖": "祖",
    "祝": "祝",
    "神": "神",
    "祥": "祥",
    "禍": "禍",
    "福": "福",
    "禅": "禪",
    "穀": "穀",
    "突": "突",
    "節": "節",
    "繁": "繁",
    "臭": "臭",
    "著": "著",
    "虚": "虛",
    "視": "視",
    "諸": "諸",
    "謹": "謹",
    "賓": "賓",
    "贈": "贈",
    "逸": "逸",
    "郎": "郞",
    "都": "都",
    "郷": "鄕",
    "響": "響",
    "頻": "頻",
    "類": "類",
    "館": "館",
    "黄": "黃",
    "黒": "黑",
    "齢": "齡",
}

# Curated Vietnamese meanings for Kokuji or rare Jōyō lacking glosses in KanjiDictVN
CURATED_VI_FALLBACK: dict[str, tuple[str, str]] = {
    "込": ("Chất vào, chen chúc, bao gồm", "NHẬP"),
    "枠": ("Khung viền, khuôn khổ", "KHUNG"),
    "畑": ("Ruộng cạn, nương rẫy", "ĐIỀN"),
    "栃": ("Cây dẻ ngựa Nhật (Tochi)", "LỆ"),
    "峠": ("Đèo núi, đỉnh cao trào", "ĐÈO"),
    "匂": ("Mùi hương, tỏa hương", "MÙI"),
    "捗": ("Tiến triển, thuận lợi", "BỘ"),
    "喩": ("Ví von, ẩn dụ, thí dụ", "DỤ"),
    "塀": ("Bức tường bao, tường rào", "BÌNH"),
    "閲": ("Duyệt xem, kiểm duyệt", "DUYỆT"),
    "駄": ("Thồ hàng, vô ích, tầm thường", "ĐÀ"),
    "鶏": ("Con gà", "KÊ"),
    "鋳": ("Đúc kim loại", "CHÚ"),
    "渓": ("Khe suối, thung lũng", "KHÊ"),
    "桟": ("Cầu gỗ, then cửa, ván lót", "SẠN"),
    "壱": ("Số một (dạng chữ lớn)", "NHẤT"),
    "弐": ("Số hai (dạng chữ lớn)", "NHỊ"),
    "薫": ("Hương thơm, hun đúc", "HUÂN"),
    "曽": ("Từng trải, tầng bậc", "TẰNG"),
    "痩": ("Gầy gò, sụt cân", "SẤU"),
    "髄": ("Tủy xương, tinh túy", "TỦY"),
    "摂": ("Tiếp nhận, nhiếp chính", "NHIẾP"),
    "醸": ("Ủ rượu, gây dựng, tạo nên", "NHƯỠNG"),
    "寛": ("Khoan dung, rộng rãi", "KHOAN"),
    "舗": ("Cửa hàng, lát đường", "PHỐ"),
    "粛": ("Nghiêm trang, túc trực", "TÚC"),
    "陥": ("Rơi vào, sụp đổ, hãm", "HÃM"),
    "釈": ("Giải thích, phóng thích", "THÍCH"),
    "稲": ("Cây lúa", "ĐẠO"),
    "駆": ("Phi nhanh, xua đuổi, chạy đua", "KHU"),
    "瀬": ("Ghềnh nước xiết, bãi cạn", "LẠI"),
    "蛍": ("Con đom đóm", "HUỲNH"),
    "竜": ("Con rồng", "LONG"),
    "涙": ("Nước mắt", "LỆ"),
    "掲": ("Nêu cao, đăng tải, treo bảng", "YẾT"),
    "恵": ("Ân huệ, ban ơn", "HUỆ"),
    "塁": ("Thành lũy, căn cứ (bóng chày)", "LŨY"),
    "縄": ("Sợi dây thừng", "THẰNG"),
    "廃": ("Phế bỏ, hoang phế", "PHẾ"),
    "縦": ("Chiều dọc, tung hoành", "TUNG"),
    "蔵": ("Kho chứa, cất giữ, tạng", "TẠNG"),
    "雑": ("Lẫn lộn, tạp nham", "TẠP"),
    "渇": ("Khát nước, cạn kiệt", "KHÁT"),
    "絶": ("Tuyệt đối, đứt đoạn, dứt", "TUYỆT"),
    "渉": ("Lội qua, giao thiệp", "THIỆP"),
    "滝": ("Thác nước, ghềnh nước xiết", "LONG"),
}

VOCAB_CHAR_ALIASES: dict[str, str] = {
    "塡": "填",
    "頰": "頬",
}

# Katakana / Hiragana -> Hepburn Romaji table
KANA_ROMAJI = {
    "きゃ": "kya", "きゅ": "kyu", "きょ": "kyo",
    "しゃ": "sha", "しゅ": "shu", "しょ": "sho",
    "ちゃ": "cha", "ちゅ": "chu", "ちょ": "cho",
    "にゃ": "nya", "にゅ": "nyu", "にょ": "nyo",
    "ひゃ": "hya", "ひゅ": "hyu", "ひょ": "hyo",
    "みゃ": "mya", "みゅ": "myu", "みょ": "myo",
    "りゃ": "rya", "りゅ": "ryu", "りょ": "ryo",
    "ぎゃ": "gya", "ぎゅ": "gyu", "ぎょ": "gyo",
    "じゃ": "ja", "じゅ": "ju", "じょ": "jo",
    "びゃ": "bya", "びゅ": "byu", "びょ": "byo",
    "ぴゃ": "pya", "ぴゅ": "pyu", "ぴょ": "pyo",
    "あ": "a", "い": "i", "う": "u", "え": "e", "お": "o",
    "か": "ka", "き": "ki", "く": "ku", "け": "ke", "こ": "ko",
    "さ": "sa", "し": "shi", "す": "su", "せ": "se", "そ": "so",
    "た": "ta", "ち": "chi", "つ": "tsu", "て": "te", "と": "to",
    "な": "na", "に": "ni", "ぬ": "nu", "ね": "ne", "の": "no",
    "は": "ha", "ひ": "hi", "ふ": "fu", "へ": "he", "ほ": "ho",
    "ま": "ma", "み": "mi", "む": "mu", "め": "me", "も": "mo",
    "や": "ya", "ゆ": "yu", "よ": "yo",
    "ら": "ra", "り": "ri", "る": "ru", "れ": "re", "ろ": "ro",
    "わ": "wa", "を": "o", "ん": "n",
    "が": "ga", "ぎ": "gi", "ぐ": "gu", "げ": "ge", "ご": "go",
    "ざ": "za", "じ": "ji", "ず": "zu", "ぜ": "ze", "ぞ": "zo",
    "だ": "da", "ぢ": "ji", "づ": "zu", "で": "de", "ど": "do",
    "ば": "ba", "び": "bi", "ぶ": "bu", "べ": "be", "ぼ": "bo",
    "ぱ": "pa", "ぴ": "pi", "ぷ": "pu", "ぺ": "pe", "ぽ": "po",
    "ぁ": "a", "ぃ": "i", "ぅ": "u", "ぇ": "e", "ぉ": "o",
    "ゔ": "vu",
}


def kata_to_hira(text: str) -> str:
    out = []
    for ch in text:
        code = ord(ch)
        if 0x30A1 <= code <= 0x30F6:
            out.append(chr(code - 0x60))
        else:
            out.append(ch)
    return "".join(out)


def hira_to_kata(text: str) -> str:
    out = []
    for ch in text:
        code = ord(ch)
        if 0x3041 <= code <= 0x3096:
            out.append(chr(code + 0x60))
        else:
            out.append(ch)
    return "".join(out)


def to_romaji(kana: str) -> str:
    hira = kata_to_hira(kana.strip())
    res: list[str] = []
    i = 0
    while i < len(hira):
        ch = hira[i]
        if ch in ("っ", "ッ"):
            if i + 1 < len(hira):
                nxt = hira[i + 1 : i + 3]
                rom = KANA_ROMAJI.get(nxt) or KANA_ROMAJI.get(hira[i + 1], "")
                if rom:
                    res.append("t" if rom.startswith("ch") else rom[0])
            i += 1
            continue
        if ch == "ー" and res:
            last = res[-1]
            if last and last[-1] in "aeiou":
                macron = {"a": "ā", "i": "ī", "u": "ū", "e": "ē", "o": "ō"}[last[-1]]
                res[-1] = last[:-1] + macron
            i += 1
            continue
        digraph = hira[i : i + 2]
        if digraph in KANA_ROMAJI:
            res.append(KANA_ROMAJI[digraph])
            i += 2
            continue
        if ch in KANA_ROMAJI:
            val = KANA_ROMAJI[ch]
            if ch == "ん" and i + 1 < len(hira):
                nxt_ch = hira[i + 1]
                if nxt_ch in "あいうえおやゆよ":
                    val = "n'"
            res.append(val)
            i += 1
            continue
        res.append(ch)
        i += 1
    out = "".join(res)
    out = (
        out.replace("oo", "ō")
        .replace("ou", "ō")
        .replace("uu", "ū")
        .replace("aa", "ā")
    )
    return out


def ensure_sources(download: bool) -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    for fname, url in SOURCES.items():
        target = CACHE_DIR / fname
        if target.exists() and not download:
            continue
        print(f"[download] {fname} <- {url}")
        req = urllib.request.Request(url, headers={"User-Agent": "KOTO-Builder/1.0"})
        with urllib.request.urlopen(req, timeout=60) as resp, open(target, "wb") as out:
            out.write(resp.read())


def parse_existing_koto_data() -> dict[str, Any]:
    # 1. search-index.json
    with open(LIB_DIR / "minna/search-index.json", encoding="utf-8") as f:
        search_entries = json.load(f)
    koto_search_chars = {e["sourceId"]: e for e in search_entries if e.get("kind") == "kanji" and e.get("sourceId")}

    # 2. KANJI_ITEMS in lib/koto-data.ts
    koto_data_ts = (LIB_DIR / "koto-data.ts").read_text(encoding="utf-8")
    core_chars = set(re.findall(r"char:\s*'([\u4e00-\u9faf])'", koto_data_ts))

    # 3. EXTENDED_CONFUSABLE_ENTRIES & OFFICIAL_JLPT_OVERRIDES & KYUJITAI_MAP & PHONETIC_FAMILIES in lib/kanji-knowledge.ts
    kk_ts = (LIB_DIR / "kanji-knowledge.ts").read_text(encoding="utf-8")
    ext_block = re.search(r"export const EXTENDED_CONFUSABLE_ENTRIES:.*?=\s*\[(.*?)\];\n", kk_ts, re.S)
    ext_chars = set(re.findall(r"char:\s*'([\u4e00-\u9faf])'", ext_block.group(1))) if ext_block else set()

    ov_block = re.search(r"const OFFICIAL_JLPT_OVERRIDES:.*?=\s*\{(.*?)\};", kk_ts, re.S)
    jlpt_overrides: dict[str, str] = {}
    if ov_block:
        for ch, lvl in re.findall(r"([\u4e00-\u9faf]):\s*'(N[1-5])'", ov_block.group(1)):
            jlpt_overrides[ch] = lvl

    kyu_block = re.search(r"export const KYUJITAI_MAP:.*?=\s*\{(.*?)\};", kk_ts, re.S)
    kyujitai_map = dict(re.findall(r"([\u4e00-\u9faf]):\s*'([\u4e00-\u9faf])'", kyu_block.group(1))) if kyu_block else {}
    for k, v in EXTRA_KYUJITAI_MAP.items():
        kyujitai_map.setdefault(k, v)

    phonetic_block = re.search(r"export const PHONETIC_FAMILIES:.*?=\s*\[(.*?)\];", kk_ts, re.S)
    phonetic_chars: set[str] = set()
    phonetic_primitives: set[str] = set()
    if phonetic_block:
        for prim, chars_str in re.findall(r"primitive:\s*'([^']+)'.*?chars:\s*\[([^\]]+)\]", phonetic_block.group(1)):
            phonetic_primitives.add(prim.split("→")[0].strip())
            for ch in re.findall(r"'([\u4e00-\u9faf])'", chars_str):
                phonetic_chars.add(ch)

    # 4. Kangxi radicals from lib/kangxi-radicals.ts (CompactTuple: [num, key, strokes, hv, vi, en, primaryPosition, variants?])
    kr_ts = (LIB_DIR / "kangxi-radicals.ts").read_text(encoding="utf-8")
    kangxi_by_num: dict[int, dict[str, Any]] = {}
    kangxi_variants: dict[str, str] = {}
    for m in re.finditer(
        r"\[\s*(\d+),\s*'([^']+)',\s*\d+,\s*'[^']+',\s*'[^']+',\s*'[^']+',\s*'([^']+)'(.*?)\]",
        kr_ts,
        re.S,
    ):
        num = int(m.group(1))
        key = m.group(2)
        pos = m.group(3)
        tail = m.group(4)
        kangxi_by_num[num] = {"key": key, "pos": pos}
        kangxi_variants[key] = key
        var_m = re.search(r"\[\s*([^\]]+)\s*\]", tail)
        if var_m:
            for v in re.findall(r"'([^']+)'", var_m.group(1)):
                kangxi_variants[v] = key

    # 5. Existing KanjiVG stroke chunks (excluding joyo chunks)
    existing_kvg_chars: set[str] = set()
    for p in sorted(LIB_DIR.glob("kanjivg-*.json")):
        if p.name.startswith("kanjivg-joyo"):
            continue
        with open(p, encoding="utf-8") as f:
            data = json.load(f)
            if isinstance(data, dict):
                existing_kvg_chars.update(data.keys())

    all_koto_chars = set(koto_search_chars.keys()) | core_chars | ext_chars
    return {
        "search": koto_search_chars,
        "core_chars": core_chars,
        "ext_chars": ext_chars,
        "all_koto_chars": all_koto_chars,
        "jlpt_overrides": jlpt_overrides,
        "kyujitai_map": kyujitai_map,
        "phonetic_chars": phonetic_chars,
        "phonetic_primitives": phonetic_primitives,
        "kangxi_by_num": kangxi_by_num,
        "kangxi_variants": kangxi_variants,
        "existing_kvg_chars": existing_kvg_chars,
    }


def load_kanjidic2() -> dict[str, dict[str, Any]]:
    kd2: dict[str, dict[str, Any]] = {}
    with gzip.open(CACHE_DIR / "kanjidic2.xml.gz", "rb") as f:
        for _, elem in ET.iterparse(f, events=("end",)):
            if elem.tag == "character":
                lit = elem.findtext("literal")
                if lit:
                    rad_num = None
                    for rv in elem.findall("radical/rad_value"):
                        if rv.attrib.get("rad_type") == "classical":
                            rad_num = int(rv.text or "0")
                            break
                    misc = elem.find("misc")
                    grade = int(misc.findtext("grade")) if misc is not None and misc.findtext("grade") else None
                    freq = int(misc.findtext("freq")) if misc is not None and misc.findtext("freq") else None
                    jlpt_old = int(misc.findtext("jlpt")) if misc is not None and misc.findtext("jlpt") else None
                    strokes_el = misc.find("stroke_count") if misc is not None else None
                    strokes = int(strokes_el.text) if strokes_el is not None and strokes_el.text else None
                    on: list[str] = []
                    kun: list[str] = []
                    meanings: list[str] = []
                    for rm in elem.findall("reading_meaning/rmgroup"):
                        for r in rm.findall("reading"):
                            rt = r.attrib.get("r_type")
                            if rt == "ja_on" and r.text:
                                on.append(r.text)
                            elif rt == "ja_kun" and r.text:
                                kun.append(r.text)
                        for m in rm.findall("meaning"):
                            if not m.attrib.get("m_lang") and m.text:
                                meanings.append(m.text)
                    kd2[lit] = {
                        "rad_num": rad_num,
                        "grade": grade,
                        "freq": freq,
                        "jlpt_old": jlpt_old,
                        "strokes": strokes,
                        "on": on,
                        "kun": kun,
                        "meanings": meanings,
                    }
                elem.clear()
    return kd2


def load_kanjidic_vn_and_unihan() -> tuple[dict[str, Any], dict[str, list[str]], dict[str, list[str]]]:
    vn_map: dict[str, Any] = {}
    with zipfile.ZipFile(CACHE_DIR / "kanjidic-vn.zip") as zf:
        for name in zf.namelist():
            if name.startswith("kanji_bank"):
                for row in json.loads(zf.read(name)):
                    vn_map[row[0]] = row

    unihan_variants: dict[str, list[str]] = {}
    unihan_kviet: dict[str, list[str]] = {}
    with zipfile.ZipFile(CACHE_DIR / "Unihan.zip") as zf:
        for line in zf.read("Unihan_Variants.txt").decode("utf-8").splitlines():
            if not line or line.startswith("#"):
                continue
            parts = line.split("\t")
            if len(parts) < 3:
                continue
            ch = chr(int(parts[0][2:], 16))
            if parts[1] in ("kTraditionalVariant", "kSemanticVariant", "kZVariant"):
                for tok in parts[2].split():
                    cp = tok.split("<")[0]
                    if cp.startswith("U+"):
                        unihan_variants.setdefault(ch, []).append(chr(int(cp[2:], 16)))

        for line in zf.read("Unihan_Readings.txt").decode("utf-8").splitlines():
            if not line or line.startswith("#"):
                continue
            parts = line.split("\t")
            if len(parts) >= 3 and parts[1] == "kVietnamese":
                ch = chr(int(parts[0][2:], 16))
                unihan_kviet[ch] = parts[2].split()

    return vn_map, unihan_variants, unihan_kviet


def map_kvg_pos(pos: str | None) -> str | None:
    if not pos:
        return None
    p = pos.lower()
    if p in ("left", "hen"):
        return "hen"
    if p in ("right", "tsukuri"):
        return "tsukuri"
    if p in ("top", "kanmuri"):
        return "kanmuri"
    if p in ("bottom", "ashi"):
        return "ashi"
    if p.startswith("tare"):
        return "tare"
    if p.startswith("nyo"):
        return "nyou"
    if p in ("kamae", "kamae1", "kamae2", "kamaec"):
        return "kamae"
    return None


def load_kanjivg(target_chars: set[str]) -> dict[str, dict[str, Any]]:
    KVG_NS = "{http://kanjivg.tagaini.net}"
    target_ids = {f"kvg:kanji_{ord(c):05x}": c for c in target_chars}
    out: dict[str, dict[str, Any]] = {}

    with gzip.open(CACHE_DIR / "kanjivg.xml.gz", "rb") as f:
        for _, elem in ET.iterparse(f, events=("end",)):
            if elem.tag == "kanji":
                kid = elem.attrib.get("id", "")
                if kid in target_ids:
                    ch = target_ids[kid]
                    paths = [p.attrib["d"] for p in elem.iter("path") if "d" in p.attrib]

                    # Inspect component groups
                    root_g = elem.find("g")
                    rad_pos: str | None = None
                    rad_glyph: str | None = None
                    comps: list[dict[str, str]] = []
                    seen_comp: set[str] = set()

                    def walk_groups(node: ET.Element, depth: int) -> None:
                        nonlocal rad_pos, rad_glyph
                        for g in list(node):
                            if g.tag != "g":
                                continue
                            el = g.attrib.get(f"{KVG_NS}element") or g.attrib.get("kvg:element")
                            orig = g.attrib.get(f"{KVG_NS}original") or g.attrib.get("kvg:original")
                            pos = g.attrib.get(f"{KVG_NS}position") or g.attrib.get("kvg:position")
                            rad = g.attrib.get(f"{KVG_NS}radical") or g.attrib.get("kvg:radical")

                            mapped_pos = map_kvg_pos(pos)
                            if rad in ("general", "tradit") and mapped_pos and not rad_pos:
                                rad_pos = mapped_pos
                            if rad in ("general", "tradit") and el and not rad_glyph:
                                rad_glyph = el

                            if depth <= 2 and el and el != ch and len(el) == 1:
                                key = orig or el
                                if key not in seen_comp and len(comps) < 4:
                                    seen_comp.add(key)
                                    c_obj: dict[str, str] = {"g": el}
                                    if orig and orig != el:
                                        c_obj["orig"] = orig
                                    if mapped_pos:
                                        c_obj["pos"] = mapped_pos
                                    if rad in ("general", "tradit"):
                                        c_obj["rad"] = rad
                                    comps.append(c_obj)
                            # Recurse if depth == 1 or if element had no single-char label
                            if depth < 2 or not el:
                                walk_groups(g, depth + 1)

                    if root_g is not None:
                        walk_groups(root_g, 1)

                    out[ch] = {
                        "paths": paths,
                        "rad_pos": rad_pos,
                        "rad_glyph": rad_glyph,
                        "comps": comps,
                    }
                elem.clear()
    return out


def clean_vi_gloss(raw_glosses: list[str], hv_list: list[str]) -> tuple[str, str]:
    """Extracts crisp Vietnamese meaning & primary uppercase Hán-Việt reading."""
    primary_hv = ""
    cleaned_meanings: list[str] = []
    seen_m: set[str] = set()

    for g in raw_glosses:
        m = re.match(r"^\[([^\]]+)\]\s*(.+)$", g.strip())
        if m:
            tag = m.group(1).strip()
            body = m.group(2).strip()
            if not primary_hv and tag and not tag.startswith("?"):
                primary_hv = tag.upper()
        else:
            body = g.strip()

        # Skip noisy cross-reference lines
        if not body or body.startswith("Xem ") or body.startswith("Như chữ ") or body.startswith("Cũng viết"):
            continue
        # Clean inline parenthetical citations & take concise clauses
        body = re.sub(r"\s*\(Xem thêm.*?\)", "", body).strip()
        body = re.sub(r"\s*\[[^\]]+\]", "", body).strip()
        # Convert nested parentheses inside body to clean commas so trailing (HAN VIET) stays unambiguous
        body = re.sub(r"\s*\(([^)]+)\)", r", \1", body).strip(" ,")
        # Split long definitions cleanly
        parts = [p.strip(" .;:") for p in re.split(r"[.;]", body) if p.strip()]
        for p in parts[:2]:
            if len(p) > 48:
                p = p.split(",")[0].strip()
            if p and p.lower() not in seen_m and not p.lower().startswith("xem "):
                seen_m.add(p.lower())
                cleaned_meanings.append(p[0].upper() + p[1:] if len(p) > 1 else p)
            if len(cleaned_meanings) >= 3:
                break
        if len(cleaned_meanings) >= 3:
            break

    if not primary_hv and hv_list:
        primary_hv = hv_list[0].upper()

    meaning_str = ", ".join(cleaned_meanings) if cleaned_meanings else ""
    return meaning_str, primary_hv


def resolve_vn_entry(
    ch: str,
    vn_map: dict[str, Any],
    kyujitai_map: dict[str, str],
    unihan_variants: dict[str, list[str]],
    unihan_kviet: dict[str, list[str]],
    en_fallback: str,
) -> tuple[str, str]:
    if ch in CURATED_VI_FALLBACK:
        body, hv = CURATED_VI_FALLBACK[ch]
        return f"{body} ({hv})", hv

    candidates = [ch]
    if ch in kyujitai_map:
        candidates.append(kyujitai_map[ch])
    candidates.extend(unihan_variants.get(ch, []))

    hv_backup: list[str] = []
    if ch in vn_map and vn_map[ch][1].strip():
        hv_backup = vn_map[ch][1].strip().split()
    elif ch in unihan_kviet:
        hv_backup = unihan_kviet[ch]

    for cand in candidates:
        row = vn_map.get(cand)
        if row and row[4]:
            m_str, hv = clean_vi_gloss(row[4], row[1].strip().split() if row[1].strip() else hv_backup)
            if m_str:
                hv_final = hv or (hv_backup[0].upper() if hv_backup else "")
                if hv_final:
                    return f"{m_str} ({hv_final})", hv_final
                return m_str, ""

    hv_final = hv_backup[0].upper() if hv_backup else ""
    if hv_final:
        return f"{en_fallback} ({hv_final})", hv_final
    return en_fallback, ""


def resolve_jlpt(
    ch: str,
    jouyou_entry: dict[str, Any],
    kd2_entry: dict[str, Any],
    koto: dict[str, Any],
) -> str:
    if ch in koto["jlpt_overrides"]:
        return koto["jlpt_overrides"][ch]
    if ch in koto["search"]:
        return koto["search"][ch]["jlpt"]
    j_new = jouyou_entry.get("jlpt_new")
    if isinstance(j_new, int) and 1 <= j_new <= 5:
        return f"N{j_new}"
    j_old = kd2_entry.get("jlpt_old")
    grade = kd2_entry.get("grade") or jouyou_entry.get("grade") or 8
    freq = kd2_entry.get("freq") or jouyou_entry.get("freq") or 2500
    if j_old == 4:
        return "N5"
    if j_old == 3:
        return "N4"
    if j_old == 2:
        return "N3" if grade <= 5 or freq <= 450 else "N2"
    if j_old == 1:
        return "N1"
    if grade <= 4 and freq <= 700:
        return "N3"
    if freq <= 950:
        return "N2"
    return "N1"


def clean_yomitan_vi(gloss_list: list[Any], is_hoang: bool = False) -> str:
    for item in gloss_list:
        if not isinstance(item, str):
            continue
        lines = [ln.strip() for ln in item.splitlines() if ln.strip()]
        if is_hoang:
            meanings = []
            for ln in lines:
                if ln.startswith("*"):
                    continue
                if ln.startswith("-"):
                    m_text = ln[1:].strip()
                    if m_text:
                        meanings.append(m_text.split(";")[0].strip())
                if len(meanings) >= 2:
                    break
            if meanings:
                out = "; ".join(meanings)
                return out[0].upper() + out[1:] if len(out) > 1 else out
        else:
            # javidic format: line0「reading」, line1〘pos〙, line2 definition, subsequent examples
            defs = []
            for ln in lines:
                if ln.startswith("「") or ln.startswith("〘"):
                    continue
                if re.search(r"[\u3040-\u30ff\u4e00-\u9faf]", ln) or ":" in ln:
                    if defs:
                        break
                    continue
                if re.match(r"^(adj|adv|n|v[15]?|vs|vi|vt|exp|prt|uk|oK|iK|ateji|arch)\b", ln, re.I):
                    parts = re.split(r";\s*", ln, maxsplit=1)
                    ln = parts[1] if len(parts) > 1 else ""
                clean = ln.strip(" .;:")
                if clean and len(clean) <= 72:
                    defs.append(clean.split(";")[0].strip())
                if len(defs) >= 2:
                    break
            if defs:
                out = "; ".join(defs)
                return out[0].upper() + out[1:] if len(out) > 1 else out
    return ""


def build_vocab_index(all_joyo_chars: set[str]) -> dict[str, list[dict[str, Any]]]:
    def load_yomitan(zip_path: Path, is_hoang: bool) -> dict[tuple[str, str], str]:
        out: dict[tuple[str, str], str] = {}
        with zipfile.ZipFile(zip_path) as zf:
            for name in sorted(zf.namelist()):
                if not name.startswith("term_bank"):
                    continue
                for row in json.loads(zf.read(name)):
                    term = row[0]
                    reading = row[1] or term
                    gloss = row[5] if len(row) > 5 else []
                    vi = clean_yomitan_vi(gloss, is_hoang=is_hoang)
                    if not vi:
                        continue
                    if (term, reading) not in out:
                        out[(term, reading)] = vi
                    if (term, "") not in out:
                        out[(term, "")] = vi
        return out

    javi = load_yomitan(CACHE_DIR / "javidic.zip", is_hoang=False)
    hoang = load_yomitan(CACHE_DIR / "hoang8f_jdict.zip", is_hoang=True)

    with zipfile.ZipFile(CACHE_DIR / "jmdict-eng-common.json.zip") as zf:
        jm_words = json.loads(zf.read(zf.namelist()[0]))["words"]

    scan_chars = set(all_joyo_chars) | set(VOCAB_CHAR_ALIASES.values())
    by_char: dict[str, list[dict[str, Any]]] = {ch: [] for ch in scan_chars}
    seen_per_char: dict[str, set[str]] = {ch: set() for ch in scan_chars}

    # Score candidate JMdict common words: shorter common kanji compounds preferred
    candidates: list[tuple[int, str, str, str, str]] = []
    for w in jm_words:
        k_forms = [kf for kf in w.get("kanji", []) if kf.get("common")] or w.get("kanji", [])
        r_forms = [rf for rf in w.get("kana", []) if rf.get("common")] or w.get("kana", [])
        if not k_forms or not r_forms:
            continue
        word = k_forms[0]["text"]
        reading = r_forms[0]["text"]
        if len(word) < 2 or len(word) > 6:
            continue
        chars = set(KANJI_RE.findall(word))
        if not chars or not (chars & scan_chars):
            continue
        # English gloss
        en_glosses: list[str] = []
        for s in w.get("sense", []):
            for g in s.get("gloss", []):
                if g.get("text"):
                    en_glosses.append(g["text"])
                if len(en_glosses) >= 2:
                    break
            if len(en_glosses) >= 2:
                break
        if not en_glosses:
            continue
        en = "; ".join(en_glosses)
        vi = javi.get((word, reading)) or javi.get((word, "")) or hoang.get((word, reading)) or hoang.get((word, "")) or en
        # Priority score: 2-char pure Kanji compounds rank highest, followed by 3-char, then okurigana words
        is_pure_kanji = all("\u4e00" <= c <= "\u9faf" for c in word)
        has_vi = 1 if vi != en else 0
        rank = (
            (100 if is_pure_kanji else 40)
            + (30 if len(word) == 2 else 15 if len(word) == 3 else 0)
            + (20 if has_vi else 0)
            + (10 if k_forms[0].get("common") else 0)
        )
        candidates.append((rank, word, reading, vi, en))

    candidates.sort(key=lambda x: (-x[0], len(x[1]), x[1]))

    for rank, word, reading, vi, en in candidates:
        for ch in set(KANJI_RE.findall(word)):
            if ch not in by_char:
                continue
            if len(by_char[ch]) >= 5 or word in seen_per_char[ch]:
                continue
            seen_per_char[ch].add(word)
            by_char[ch].append(
                {
                    "w": word,
                    "r": reading,
                    "rm": to_romaji(reading),
                    "vi": vi,
                    "en": en,
                }
            )

    # Backfill the ~40 rare Kanji with 0 hits in jmdict-eng-common using hoang/javi directly
    zero_chars = {ch for ch, lst in by_char.items() if len(lst) == 0}
    if zero_chars:
        fallback_items: list[tuple[int, str, str, str]] = []
        for (term, reading), vi in list(javi.items()) + list(hoang.items()):
            if not reading or len(term) < 2 or len(term) > 5:
                continue
            t_chars = set(KANJI_RE.findall(term))
            if not (t_chars & zero_chars):
                continue
            pure = 1 if all("\u4e00" <= c <= "\u9faf" for c in term) else 0
            fallback_items.append((pure * 10 - len(term), term, reading, vi))
        fallback_items.sort(key=lambda x: (-x[0], x[1]))
        for _, term, reading, vi in fallback_items:
            for ch in set(KANJI_RE.findall(term)) & zero_chars:
                if len(by_char[ch]) >= 4 or term in seen_per_char[ch]:
                    continue
                seen_per_char[ch].add(term)
                by_char[ch].append(
                    {
                        "w": term,
                        "r": reading,
                        "rm": to_romaji(reading),
                        "vi": vi,
                        "en": vi,
                    }
                )

    for orig_ch, alias_ch in VOCAB_CHAR_ALIASES.items():
        if orig_ch in by_char and not by_char[orig_ch] and by_char.get(alias_ch):
            by_char[orig_ch] = by_char[alias_ch][:4]

    return by_char


def main() -> None:
    parser = argparse.ArgumentParser(description="Build KOTO Master 2,136 Jōyō Kanji & chunked datasets")
    parser.add_argument("--download", action="store_true", help="Force re-download source archives")
    args = parser.parse_args()

    ensure_sources(args.download)

    print("[1/5] Parsing KOTO existing curriculum & radical tables...")
    koto = parse_existing_koto_data()
    print(f"      Existing KOTO Kanji: {len(koto['all_koto_chars'])}, Existing KanjiVG glyphs: {len(koto['existing_kvg_chars'])}")

    print("[2/5] Loading kanji-jouyou.json, KANJIDIC2, KanjiDictVN & Unihan...")
    with open(CACHE_DIR / "kanji-jouyou.json", encoding="utf-8") as f:
        jouyou: dict[str, Any] = json.load(f)
    kd2 = load_kanjidic2()
    vn_map, unihan_variants, unihan_kviet = load_kanjidic_vn_and_unihan()

    all_joyo_chars = set(jouyou.keys())
    need_kvg_chars = (all_joyo_chars | koto["all_koto_chars"]) - koto["existing_kvg_chars"]
    print(f"[3/5] Extracting KanjiVG XML strokes & component trees (all {len(all_joyo_chars)} Jōyō)...")
    kvg_data = load_kanjivg(all_joyo_chars | koto["all_koto_chars"])
    print(f"      KanjiVG parsed: {len(kvg_data)} characters ({len(need_kvg_chars)} new stroke vectors)")

    print("[4/5] Building N5-N1 bilingual compound chunks from JMdict + Javidic + Hoang8f...")
    vocab_by_char = build_vocab_index(all_joyo_chars)
    covered_vocab = sum(1 for ch in all_joyo_chars if vocab_by_char.get(ch))
    print(f"      Compounds populated: {covered_vocab}/{len(all_joyo_chars)} Jōyō Kanji")

    print("[5/5] Writing Master Index, KanjiVG chunks & Vocab chunks...")
    meta_patches: dict[str, Any] = {}
    extended_entries: list[dict[str, Any]] = []
    vocab_packs: dict[str, dict[str, list[dict[str, Any]]]] = {
        "n5": {},
        "n4": {},
        "n3": {},
        "n2": {},
        "n1a": {},
        "n1b": {},
    }

    jlpt_rank = {"N5": 1, "N4": 2, "N3": 3, "N2": 4, "N1": 5}
    sorted_joyo = sorted(
        jouyou.keys(),
        key=lambda c: (
            jlpt_rank.get(resolve_jlpt(c, jouyou[c], kd2.get(c, {}), koto), 5),
            kd2.get(c, {}).get("freq") or 9999,
            kd2.get(c, {}).get("strokes") or 99,
            ord(c),
        ),
    )

    n1_counter = 0
    for ch in sorted_joyo:
        j_info = jouyou[ch]
        kd_info = kd2.get(ch, {})
        kvg_info = kvg_data.get(ch, {})

        official_jlpt = resolve_jlpt(ch, j_info, kd_info, koto)
        grade = kd_info.get("grade") or j_info.get("grade")
        freq = kd_info.get("freq") or j_info.get("freq")
        strokes = kd_info.get("strokes") or j_info.get("strokes") or len(kvg_info.get("paths", []))
        rad_num = kd_info.get("rad_num")
        kangxi_meta = koto["kangxi_by_num"].get(rad_num) if rad_num else None

        rad_key = kangxi_meta["key"] if kangxi_meta else ""
        if not rad_key and kvg_info.get("rad_glyph"):
            rad_key = koto["kangxi_variants"].get(kvg_info["rad_glyph"], kvg_info["rad_glyph"])
        rad_pos = kvg_info.get("rad_pos") or (kangxi_meta["pos"] if kangxi_meta else None)

        # Build compact meta patch for EVERY Jōyō character (including existing 616)
        patch: dict[str, Any] = {}
        if grade is not None:
            patch["g"] = grade
        if freq is not None:
            patch["f"] = freq
        if rad_pos:
            patch["rp"] = rad_pos
        if kvg_info.get("comps"):
            patch["c"] = kvg_info["comps"]
        meta_patches[ch] = patch

        # Assign vocab pack ID (only extended Jōyō or curriculum Kanji needing extra N2-N1 compounds)
        if official_jlpt == "N5":
            vpack = "n5"
        elif official_jlpt == "N4":
            vpack = "n4"
        elif official_jlpt == "N3":
            vpack = "n3"
        elif official_jlpt == "N2":
            vpack = "n2"
        else:
            n1_counter += 1
            vpack = "n1a" if n1_counter <= 550 else "n1b"

        if vocab_by_char.get(ch):
            vocab_packs[vpack][ch] = vocab_by_char[ch]

        # Skip extendedEntry emission for KOTO's existing 616 (preserves lesson/sourceId/mnemonic/hanViet)
        if ch in koto["all_koto_chars"]:
            continue

        meanings_en_list = kd_info.get("meanings") or j_info.get("meanings") or []
        meaning_en = " / ".join(meanings_en_list[:3]) if meanings_en_list else ch
        short_en = meanings_en_list[0] if meanings_en_list else ch
        meaning_vi, han_viet = resolve_vn_entry(
            ch, vn_map, koto["kyujitai_map"], unihan_variants, unihan_kviet, short_en
        )

        on_list = [hira_to_kata(r) for r in (kd_info.get("on") or j_info.get("readings_on") or [])]
        kun_list = kd_info.get("kun") or j_info.get("readings_kun") or []
        onyomi = "・".join(on_list[:4]) if on_list else "—"
        kunyomi = "・".join(kun_list[:4]) if kun_list else "—"

        entry_obj: dict[str, Any] = {
            "c": ch,
            "jlpt": official_jlpt,
            "s": strokes,
            "r": rad_key or (kvg_info.get("rad_glyph") or "一"),
            "rn": rad_num or 1,
            "on": onyomi,
            "kun": kunyomi,
            "en": meaning_en,
            "vi": meaning_vi,
            "hv": han_viet,
            "vp": vpack,
        }
        if ch in koto["kyujitai_map"]:
            entry_obj["kyu"] = koto["kyujitai_map"][ch]
        extended_entries.append(entry_obj)

    # Emit lib/kanji-joyo-master.json
    master_payload = {
        "version": "joyo-2026.1",
        "totalJoyo": len(all_joyo_chars),
        "extendedCount": len(extended_entries),
        "metaPatches": meta_patches,
        "extendedEntries": extended_entries,
    }
    master_path = LIB_DIR / "kanji-joyo-master.json"
    with open(master_path, "w", encoding="utf-8") as f:
        json.dump(master_payload, f, ensure_ascii=False, separators=(",", ":"))

    # Emit 6 balanced lazy KanjiVG stroke chunks for new glyphs + O(1) index map
    sorted_new_kvg = [
        ch for ch in sorted_joyo if ch in need_kvg_chars and kvg_data.get(ch, {}).get("paths")
    ]
    # Also include any non-Joyo KOTO extended chars missing from existing chunks
    for ch in sorted(need_kvg_chars - set(sorted_new_kvg)):
        if kvg_data.get(ch, {}).get("paths"):
            sorted_new_kvg.append(ch)

    num_chunks = 6
    chunk_size = max(1, (len(sorted_new_kvg) + num_chunks - 1) // num_chunks)
    kvg_index_map: dict[str, str] = {}

    for idx in range(num_chunks):
        pack_id = f"joyo{idx + 1}"
        slice_chars = sorted_new_kvg[idx * chunk_size : (idx + 1) * chunk_size]
        pack_dict = {ch: kvg_data[ch]["paths"] for ch in slice_chars}
        for ch in slice_chars:
            kvg_index_map[ch] = pack_id
        out_file = LIB_DIR / f"kanjivg-joyo-{idx + 1}.json"
        with open(out_file, "w", encoding="utf-8") as f:
            json.dump(pack_dict, f, ensure_ascii=False, separators=(",", ":"))

    with open(LIB_DIR / "kanjivg-joyo-index.json", "w", encoding="utf-8") as f:
        json.dump(kvg_index_map, f, ensure_ascii=False, separators=(",", ":"))

    # Emit 6 lazy compound vocab packs
    for vpack, data in vocab_packs.items():
        with open(LIB_DIR / f"kanji-vocab-joyo-{vpack}.json", "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))

    # Summary stats
    dist = {"N5": 0, "N4": 0, "N3": 0, "N2": 0, "N1": 0}
    for ch in sorted_joyo:
        dist[resolve_jlpt(ch, jouyou[ch], kd2.get(ch, {}), koto)] += 1

    print("\n=== KOTO Master Jōyō Build Complete ===")
    print(f"  Total Jōyō processed : {len(sorted_joyo)}")
    print(f"  Preserved KOTO core  : {len(koto['all_koto_chars'])}")
    print(f"  Added Jōyō extended  : {len(extended_entries)}")
    print(f"  JLPT distribution    : {dist}")
    print(f"  New KanjiVG vectors  : {len(sorted_new_kvg)} across 6 lazy chunks")
    print(f"  Master index size    : {master_path.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
